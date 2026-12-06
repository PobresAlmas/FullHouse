import { IsEnum } from "class-validator";

export enum TextSizePreference {
    DEFAULT = "DEFAULT",
    LARGE = "LARGE",
    EXTRA_LARGE = "EXTRA_LARGE",
}

export class UpdateTextSizeDto {
    @IsEnum(TextSizePreference)
    textSize!: TextSizePreference;
}
