import { IsDateString, IsInt, Matches, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateBookingDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  spaceId: number;

  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  endTime: string;
}