export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const nowIso = () => new Date().toISOString();

/** Attach display names; never adds data the caller couldn't already see. */
export function enrichCase(c, store) {
  return {
    ...c,
    studentName: store.getUser(c.studentId)?.name ?? c.studentId,
    assigneeName: store.getUser(c.assignedTo)?.name ?? null,
    escalatedToName: c.escalatedTo ? store.getUser(c.escalatedTo)?.name ?? null : null,
  };
}

export function requireStudent(store, studentId) {
  const student = store.getUser(studentId);
  if (!student || student.role !== 'student') throw new HttpError(404, 'Student not found');
  return student;
}
