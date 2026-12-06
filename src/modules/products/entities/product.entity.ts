import { ArgsType, Field, InputType, Int, ObjectType } from "@nestjs/graphql";
import { IsNotEmpty } from "class-validator";

@ObjectType()
export class sayHiType {
    @Field(() => String, { nullable: true })
    message: string

    @Field(() => Int, { nullable: true })
    age: number
}

@ArgsType()
export class sayHiArgs{
    @Field(()=>String)
    @IsNotEmpty()
    name:string
}


@InputType()
export class sayHiInputs{
    @Field(()=>String)
    @IsNotEmpty()
    name:string
}