export class StopMapVO {
    stopMapId?: number;
    routeMapId?: number;
    routeId!: number;
    stopLocation!: string;
    sortNumber!: number;
    createdBy!: string;
    creationDate?: Date;
    updatedBy?: string;
    updationDate?: Date;
  }