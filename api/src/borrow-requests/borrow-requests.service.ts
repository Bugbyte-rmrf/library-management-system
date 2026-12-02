import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BorrowStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

const LOAN_PERIOD_DAYS = 14;
const FINE_RATE_PER_DAY = 1;
const ACTIVE_STATUSES: BorrowStatus[] = ['PENDING', 'APPROVED', 'BORROWED'];

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const books = await transaction.book.findMany({
          where: { id: { in: dto.bookIds } },
          select: { id: true, availableCopies: true },
        });
        const foundIds = new Set(books.map((book) => book.id));
        const missingIds = dto.bookIds.filter((bookId) => !foundIds.has(bookId));
        if (missingIds.length) {
          throw new NotFoundException(`Book(s) not found: ${missingIds.join(', ')}`);
        }

        const existing = await transaction.borrowRequest.findFirst({
          where: {
            userId,
            bookId: { in: dto.bookIds },
            status: { in: ACTIVE_STATUSES },
          },
          select: { bookId: true },
        });
        if (existing) {
          throw new ConflictException(`An active request already exists for book ${existing.bookId}`);
        }

        const unavailable = books.find((book) => book.availableCopies < 1);
        if (unavailable) {
          throw new ConflictException(`Book ${unavailable.id} has no copies available`);
        }

        return Promise.all(
          dto.bookIds.map((bookId) =>
            transaction.borrowRequest.create({
              data: { userId, bookId },
              include: { book: true },
            }),
          ),
        );
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error: unknown) {
      if (this.isSerializationError(error)) {
        throw new ConflictException('The request conflicted with another library transaction. Please retry.');
      }
      throw error;
    }
  }

  findAll() {
    return this.prisma.borrowRequest.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: true,
      },
      orderBy: { requestedAt: 'desc' },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const request = await transaction.borrowRequest.findUnique({ where: { id } });
        if (!request) throw new NotFoundException(`Borrow request ${id} was not found`);
        if (request.status === dto.status) {
          return transaction.borrowRequest.findUnique({
            where: { id },
            include: { user: { select: { id: true, name: true, email: true } }, book: true },
          });
        }

        const allowedTransitions: Record<BorrowStatus, BorrowStatus[]> = {
          PENDING: ['APPROVED', 'REJECTED'],
          APPROVED: ['BORROWED', 'REJECTED'],
          BORROWED: ['RETURNED'],
          RETURNED: [],
          REJECTED: [],
        };
        if (!allowedTransitions[request.status].includes(dto.status)) {
          throw new BadRequestException(`Cannot change a ${request.status} request to ${dto.status}`);
        }

        const now = new Date();
        const data: Prisma.BorrowRequestUpdateInput = { status: dto.status };

        if (dto.status === 'APPROVED') {
          const inventory = await transaction.book.updateMany({
            where: { id: request.bookId, availableCopies: { gt: 0 } },
            data: { availableCopies: { decrement: 1 } },
          });
          if (inventory.count !== 1) {
            throw new ConflictException(`Book ${request.bookId} has no copies available`);
          }
        }

        if (request.status === 'APPROVED' && dto.status === 'REJECTED') {
          await transaction.book.update({
            where: { id: request.bookId },
            data: { availableCopies: { increment: 1 } },
          });
        }

        if (dto.status === 'BORROWED') {
          data.borrowedAt = now;
          data.dueDate = new Date(now.getTime() + LOAN_PERIOD_DAYS * 24 * 60 * 60 * 1000);
        }

        if (dto.status === 'RETURNED') {
          if (!request.dueDate) throw new BadRequestException('Borrow request has no due date');
          const returnDate = dto.returnDate ? new Date(dto.returnDate) : now;
          if (request.borrowedAt && returnDate < request.borrowedAt) {
            throw new BadRequestException('Return date cannot be before the borrow date');
          }

          data.returnedAt = returnDate;
          data.fineAmount = calculateFine(request.dueDate, returnDate, FINE_RATE_PER_DAY);
          await transaction.book.update({
            where: { id: request.bookId },
            data: { availableCopies: { increment: 1 } },
          });
        }

        return transaction.borrowRequest.update({
          where: { id },
          data,
          include: { user: { select: { id: true, name: true, email: true } }, book: true },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error: unknown) {
      if (this.isSerializationError(error)) {
        throw new ConflictException('The request changed during this update. Please retry.');
      }
      throw error;
    }
  }

  private isSerializationError(error: unknown): boolean {
    return !!error && typeof error === 'object' && 'code' in error && error.code === 'P2034';
  }
}