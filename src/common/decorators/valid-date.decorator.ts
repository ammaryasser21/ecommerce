import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'validateDate', async: false })
export class ValidateDate implements ValidatorConstraintInterface {
  validate(value: Date, args: ValidationArguments) {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      return false;
    }

    const pro = args.constraints[0] as string;
    const compareDate =
      pro === 'now' ? new Date() : (args.object as Record<string, unknown>)[pro];

    if (!(compareDate instanceof Date) || Number.isNaN(compareDate.getTime())) {
      return false;
    }

    return value.getTime() > compareDate.getTime();
  }

  defaultMessage(args: ValidationArguments) {
    return args.constraints[0] === 'now'
      ? 'start date must be greater than current date'
      : 'end date must be greater than start date';
  }
}

export function IsValidDate(
  pro: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'validateDate',
      target: object.constructor,
      propertyName,
      constraints: [pro],
      options: validationOptions,
      validator: ValidateDate,
    });
  };
}
