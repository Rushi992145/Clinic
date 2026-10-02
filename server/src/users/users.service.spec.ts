import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { UsersService } from './users.service';
import { User } from './schemas/user.schema';

describe('UsersService', () => {
  let service: UsersService;

  const mockUserModel = {
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    create: jest.fn(),
    updateOne: jest.fn(),
    countDocuments: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: mockUserModel },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  it('rejects creating a user when the username is already taken', async () => {
    mockUserModel.findOne.mockResolvedValue({ _id: new Types.ObjectId(), username: 'rushikesh' });

    await expect(
      service.create({
        mobileNumber: '9876543210',
        fullName: 'Rushikesh',
        role: 'PATIENT' as any,
        username: 'rushikesh',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects updating a username that belongs to another user', async () => {
    const ownUserId = new Types.ObjectId().toString();
    const otherUserId = new Types.ObjectId().toString();

    mockUserModel.findOne.mockResolvedValue({ _id: otherUserId, username: 'newname' });

    await expect(
      service.updateProfile(ownUserId, { username: 'newname' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
