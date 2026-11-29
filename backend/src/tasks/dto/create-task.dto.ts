import { Transform } from "class-transformer";
import {
    ArrayMaxSize,
    IsArray,
    IsBoolean,
    IsDateString,
    IsEnum,
    IsInt,
    IsOptional,
    IsString,
    IsUUID,
    Max,
    MaxLength,
    Min,
    MinLength,
    Matches,
} from "class-validator";

export enum TaskPeriodicity {
    DIARIA = "DIARIA",
    SEMANAL = "SEMANAL",
    QUINZENAL = "QUINZENAL",
    MENSAL = "MENSAL",
    PERSONALIZADA = "PERSONALIZADA",
}

export enum TaskAssignmentType {
    FIXA = "FIXA",
    RODIZIO = "RODIZIO",
}

export enum TaskVisibility {
    PUBLICA = "PUBLICA",
    PRIVADA = "PRIVADA",
}

export class CreateTaskDto {
    @IsString()
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @MinLength(1, { message: "Informe o título da tarefa." })
    @MaxLength(150, { message: "O título deve ter no máximo 150 caracteres." })
    title!: string;

    @IsOptional()
    @IsString()
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @MaxLength(2000, { message: "A descrição deve ter no máximo 2000 caracteres." })
    description?: string | null;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(20)
    @IsString({ each: true })
    @MaxLength(40, { each: true })
    tags?: string[];

    @IsOptional()
    @IsUUID("4", { message: "Selecione um responsável válido." })
    assigneeId?: string | null;

    @IsOptional()
    @IsEnum(TaskAssignmentType)
    assignmentType?: TaskAssignmentType;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(50)
    @IsUUID("4", { each: true })
    assigneeIds?: string[];

    @IsOptional()
    @IsString()
    @Matches(/^#[0-9A-Fa-f]{6}$/)
    color?: string | null;

    @IsOptional()
    @IsEnum(TaskVisibility)
    visibility?: TaskVisibility;

    @IsDateString({}, { message: "Informe uma data e horário válidos." })
    dueAt!: string;

    @IsOptional()
    @IsBoolean()
    repeats?: boolean;

    @IsOptional()
    @IsEnum(TaskPeriodicity, { message: "Selecione uma frequência válida." })
    periodicity?: TaskPeriodicity;

    @IsOptional()
    @IsDateString({}, { message: "Informe uma data final de repetição válida." })
    recurrenceEndAt?: string | null;

    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(43200)
    reminderMinutesBefore?: number | null;
}
