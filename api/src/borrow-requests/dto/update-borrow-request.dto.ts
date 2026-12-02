import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { BorrowStatus } from '../../generated/prisma/client';

export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status: BorrowStatus;

  @IsOptional()
  @IsDateString()
  returnDate?: string;
}