import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

type AuthenticatedRequest = { user: { id: number } };

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('spaces')
  @UseGuards(JwtAuthGuard)
  findSpaces() {
    return this.bookings.findSpaces();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    return this.bookings.create(request.user.id, dto);
  }

  @Get()
  @Roles('LIBRARIAN')
  @UseGuards(JwtAuthGuard, RolesGuard)
  findAll() {
    return this.bookings.findAll();
  }
}