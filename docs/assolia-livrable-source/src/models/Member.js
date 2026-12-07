export class Member {
  constructor(record) {
    Object.assign(this, record)
  }

  static hasDuplicateEmail(members, email, excludedId) {
    const normalizedEmail = email.trim().toLowerCase()
    return members.some((member) => member.id !== excludedId && member.email.toLowerCase() === normalizedEmail)
  }

  get initials() {
    return this.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  }
}
