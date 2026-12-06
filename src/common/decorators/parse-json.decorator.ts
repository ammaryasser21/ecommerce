
import { Transform } from 'class-transformer';

export function ParseJsonArray() {
    return Transform(({ value }) => {
        if (typeof value !== 'string') return value;

        try {
            const parsed = JSON.parse(value);

            return Array.isArray(parsed) ? parsed : [parsed];
        } catch {
            return [value];
        }
    });
}
