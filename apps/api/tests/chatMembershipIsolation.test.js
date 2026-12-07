import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';

import { setPrismaForTests } from '../src/lib/prisma.js';
import { createApp } from '../src/app.js';
import { createFakePrisma } from './helpers/fakePrisma.js';
import { signAccessToken } from './setup.js';

let app;
let fakePrisma;
let teacher;
let student;
let room;
let teacherToken;
let studentToken;
let memberships;

beforeEach(async () => {
  fakePrisma = createFakePrisma();
  setPrismaForTests(fakePrisma);
  app = createApp();

  teacher = await fakePrisma.user.create({
    data: { email: 'teacher@school-a.test', name: 'Teacher', role: 'TEACHER', schoolId: 'school-a' },
  });
  student = await fakePrisma.user.create({
    data: { email: 'student@school-b.test', name: 'Student', role: 'STUDENT', schoolId: 'school-b' },
  });
  teacherToken = await signAccessToken({ sub: teacher.id, role: teacher.role });
  studentToken = await signAccessToken({ sub: student.id, role: student.role });

  room = { id: 'room-a', schoolId: 'school-a', name: 'Class A', type: 'class', createdBy: teacher.id };
  memberships = [{ id: 'membership-teacher', roomId: room.id, userId: teacher.id }];
  fakePrisma.chatRoom = {
    async findUnique({ where }) {
      if (where.id !== room.id) return null;
      return { ...room, members: memberships.filter((member) => member.roomId === room.id) };
    },
  };
  fakePrisma.chatMember = {
    async create({ data }) {
      const member = { id: `membership-${memberships.length}`, ...data };
      memberships.push(member);
      return member;
    },
  };
  fakePrisma.chatMessage = { async findMany() { return []; } };
});

describe('chat membership school isolation', () => {
  it('does not grant a user from another school room access through member-add', async () => {
    const addResponse = await request(app)
      .post(`/api/chat/rooms/${room.id}/members`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ userId: student.id });

    expect(addResponse.status).toBe(403);
    expect(memberships.map((member) => member.userId)).toEqual([teacher.id]);

    const readResponse = await request(app)
      .get(`/api/chat/rooms/${room.id}/messages`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(readResponse.status).toBe(403);
  });
});
