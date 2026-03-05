/**
 * Vehicle Type Master Value Object
 * Maps to VTypeMasterVO Java class
 */
export class VTypeMasterVO {
    vtypeId!: number;
    vtypeName!: string;
    vShortName!: string;
    mileage!: number;
    fuelType!: string;
    noOfSeats!: number;
    seatingImageUrl!: string;
    seatingInfo!: string;
    vehicleType!: string;

    constructor() {
        // Initialize with default values if needed
    }
}