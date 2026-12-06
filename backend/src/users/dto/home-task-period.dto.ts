import { IsEnum } from "class-validator";

export enum HomeTaskPeriod {
    DAY = "DAY",
    WEEK = "WEEK",
    MONTH = "MONTH",
}

export class UpdateHomeTaskPeriodDto {
    @IsEnum(HomeTaskPeriod)
    period!: HomeTaskPeriod;
}
