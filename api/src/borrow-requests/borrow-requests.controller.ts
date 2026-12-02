import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { BorrowRequestsService } from './borrow-requests.service';

type AuthenticatedRequest = { user: { id: number } };

@Controller('borrow-requests')
export class BorrowRequestsController {
  constructor(private readonly borrowRequests: BorrowRequestsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateBorrowRequestDto) {
    return this.borrowRequests.create(request.user.id, dto);
  }

  @Get()
  @Roles('LIBRARIAN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  findAll() {
    return this.borrowRequests.findAll();
  }

  @Patch(':id')
  @Roles('LIBRARIAN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequests.updateStatus(id, dto);
  }
}