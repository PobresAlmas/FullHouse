import { Transform, Type } from "class-transformer";
import {
    IsArray,
    IsBoolean,
    IsDateString,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    ValidateNested,
} from "class-validator";
import { ExpenseAllocationDto } from "./create-expense.dto.js";

export class UpdateExpenseRecurrenceDto {
    @IsOptional()
    @IsString()
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @MaxLength(255)
    description?: string;

    @IsOptional()
    @IsString()
    @Matches(/^(?=.*[1-9])\d{1,10}(?:[.,]\d{1,2})?$/)
    amount?: string;

    @IsOptional()
    @IsDateString({ strict: true })
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    endDate?: string | null;

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ExpenseAllocationDto)
    allocations?: ExpenseAllocationDto[] | null;

    @IsOptional()
    @IsBoolean()
    assumeResponsibility?: boolean;
}
