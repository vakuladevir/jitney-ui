export class RouteMapVO {
    routeMapId?: number;
    routeMapCode?: string;
    fromLocation!: string;
    toLocation!: string;
    viaLocation!: string;
    distanceKm!: number;
    tollCount?: number;
    driverBeta?: number;
    createdBy!: string;
    creationDate?: Date;
    updatedBy?: string;
    updationDate?: Date;
  }
  