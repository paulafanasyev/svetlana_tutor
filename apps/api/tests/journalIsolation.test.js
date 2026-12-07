import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';

import { setPrismaForTests } from '../src/lib/prisma.js';
import { createApp } from '../src/app.js';
import { createFakePrisma } from './helpers/fakePrisma.js';

let app;
let fakePrisma;
let teacherA;
let teacherB;
let student;
let classA;
let classB;

async function createAccount(role, email) {
  const registration = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'password123', name: role });
  const id = registration.body.user.id;
  if (role === 'TEACHER') {
    await fakePrisma.user.update({ where: { id }, data: { role } });
  }
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'password123' });
  return { id, token: login.body.accessToken };
}

const auth = (user) => ({ Authorization: `Bearer ${user.token}` });

beforeEach(async () => {
  fakePrisma = createFakePrisma();
  setPrismaForTests(fakePrisma);
  app = createApp();

  teacherA = await createAccount('TEACHER', 'teacher-a@example.com');
  teacherB = await createAccount('TEACHER', 'teacher-b@example.com');
  student = await createAccount('STUDENT', 'student@example.com');

  classA = await fakePrisma.class.create({ data: { name: '5A', teacherId: teacherA.id } });
  classB = await fakePrisma.class.create({ data: { name: '5B', teacherId: teacherB.id } });
  await fakePrisma.enrollment.create({ data: { classId: classA.id, studentId: student.id } });
  await fakePrisma.enrollment.create({ data: { classId: classB.id, studentId: student.id } });
  await fakePrisma.journalEntry.create({
    data: { studentId: student.id, classId: classA.id, teacherId: teacherA.id, kind: 'quiz', topic: 'algebra-A', mark: 5 },
  });
  await fakePrisma.journalEntry.create({
    data: { studentId: student.id, classId: classB.id, teacherId: teacherB.id, kind: 'quiz', topic: 'algebra-B', mark: 2 },
  });
});

describe('teacher journal class isolation', () => {
  it('does not expose another class journal entries when filtering by student only', async () => {
    const response = await request(app)
      .get(`/api/journal?studentId=${student.id}`)
      .set(auth(teacherA));

    expect(response.status).toBe(200);
    expect(response.body.map((entry) => entry.topic)).toEqual(['algebra-A']);
  });
});
