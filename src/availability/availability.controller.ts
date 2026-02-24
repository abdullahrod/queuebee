import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { AvailabilityService } from './availability.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';

@ApiTags('availability')
@Controller('availability')
@Public()
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get()
  @ApiOperation({ summary: 'Get available time slots for a date (public)' })
  getSlots(@Query() query: AvailabilityQueryDto) {
    return this.availabilityService.getAvailableSlots(
      query.locationId,
      query.serviceId,
      query.date,
    );
  }
}
