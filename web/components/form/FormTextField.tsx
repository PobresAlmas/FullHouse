import TextField from "@/features/auth/components/TextField";
import { FieldValues, Path, UseFormReturn } from "react-hook-form";

interface FormTextFieldProps<T extends FieldValues> {
    name: Path<T>;
    label: string;
    form: UseFormReturn<T>;
    type?: string;
    placeholder?: string;
    testId?: string;
}

export default function FormTextField<T extends FieldValues>({
    name,
    label,
    type,
    placeholder,
    form,
    testId,
}: FormTextFieldProps<T>) {
    return (
        <TextField
            id={String(name)}
            label={label}
            type={type}
            placeholder={placeholder}
            data-cy={testId}
            {...form.register(name)}
            error={form.formState.errors[name]?.message as string}
        />
    );
}
