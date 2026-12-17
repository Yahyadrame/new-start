import { Controller, Get, Inject } from '@nestjs/common';
import { MaintenanceService } from './maintenance.js';

/** État public : l'appli des élèves sait ainsi s'il faut afficher la page de pause. */
@Controller('maintenance')
export class MaintenanceController {
  constructor(@Inject(MaintenanceService) private readonly maintenance: MaintenanceService) {}

  @Get()
  async state() {
    return { enabled: await this.maintenance.isOn() };
  }
}
