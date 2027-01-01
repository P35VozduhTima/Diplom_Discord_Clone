import { IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @Length(3, 32)
  @Matches(/^[\p{L}\p{N}_.-]+$/u, { message: 'nickname contains invalid characters' })
  nickname: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}

export class LoginDto {
  @IsString()
  @MaxLength(32)
  nickname: string;

  @IsString()
  @MaxLength(128)
  password: string;
}
