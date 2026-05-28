import { IsEmail, IsString, MinLength, IsOptional } from 'class-validator';

export class RegisterDto {
  @IsString() firstName: string;
  @IsString() lastName: string;
  @IsOptional() @IsString() middleName?: string;
  @IsEmail() email: string;
  @IsString() @MinLength(6) password: string;
}
