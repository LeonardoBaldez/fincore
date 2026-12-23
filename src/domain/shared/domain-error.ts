export abstract class DomainError extends Error {}

/** Os dados informados não respeitam uma regra. */
export class ValidationError extends DomainError {}

export class NotFoundError extends DomainError {}

/** A ação não é permitida no estado atual do registro. */
export class ConflictError extends DomainError {}
