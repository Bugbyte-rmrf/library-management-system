import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  findAll() {
    return this.prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        space: true,
      },
      orderBy: { startAt: 'asc' },
    });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const startAt = this.toDateTime(dto.date, dto.startTime);
    const endAt = this.toDateTime(dto.date, dto.endTime);
    if (endAt <= startAt) throw new BadRequestException('End time must be later than start time');

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const space = await transaction.space.findUnique({ where: { id: dto.spaceId } });
        if (!space) throw new NotFoundException(`Space ${dto.spaceId} was not found`);

        const conflict = await transaction.booking.findFirst({
          where: {
            spaceId: dto.spaceId,
            status: { not: BookingStatus.CANCELLED },
            startAt: { lt: endAt },
            endAt: { gt: startAt },
          },
          select: { id: true },
        });
        if (conflict) throw new ConflictException('This space is already booked for part of that time');

        return transaction.booking.create({
          data: { userId, spaceId: dto.spaceId, startAt, endAt },
          include: { space: true },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error: unknown) {
      if (this.isSerializationError(error)) {
        throw new ConflictException('This space was booked by another request. Please choose another time.');
      }
      throw error;
    }
  }

  private toDateTime(date: string, time: string): Date {
    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    const value = new Date(Date.UTC(year, month - 1, day, hours, minutes));
    if (
      value.getUTCFullYear() !== year ||
      value.getUTCMonth() !== month - 1 ||
      value.getUTCDate() !== day
    ) {
      throw new BadRequestException('Date is not a valid calendar date');
    }
    return value;
  }

  private isSerializationError(error: unknown): boolean {
    return !!error && typeof error === 'object' && 'code' in error && error.code === 'P2034';
  }
}