import { Args, Mutation, Query, Resolver } from "@nestjs/graphql";
import { sayHiArgs, sayHiInputs, sayHiType } from "./entities/product.entity.js";
import { RequireRoles } from "../../common/decorators/roles.decorator.js";
import { Role } from "../../common/enums/role.js";

@Resolver()
export class ProductResolver {
    constructor() { }

    @Query(
        () => sayHiType,
        {
            nullable: false,
            name: 'hello',
            description: 'desc',
            defaultValue: ''
        }
    )
    sayHi(
        @Args() data:sayHiArgs
    ): { message: String } {
        return { message: data.name }
    }


    @RequireRoles(Role.ADMIN)
    @Mutation(
        () => sayHiType,
        {
            nullable: false,
            name: 'hello',
            description: 'desc',
            defaultValue: ''
        }
    )
    sayHiMutation(
        @Args() data:sayHiInputs
    ): { message: String } {
        return { message: data.name }
    }
}