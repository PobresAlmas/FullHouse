import { Button } from "@/components/ui/button";

interface SubmitButtonProps {
    text: string;
    disabled?: boolean;
    testId?: string;
}

export default function SubmitButton({ text, disabled = false, testId }: SubmitButtonProps) {
    return (
        <Button
            type="submit"
            disabled={disabled}
            data-cy={testId}
            className="w-full bg-secondary cursor-pointer font-bold"
        >
            {text}
        </Button>
    );
}
