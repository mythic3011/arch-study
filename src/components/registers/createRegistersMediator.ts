import { RegistersMediator, RegistersRepository } from "@domain/registers/services";
import { registersDomainCatalog } from "@lib/registries/registers";

export function createRegistersMediator(): RegistersMediator {
  return new RegistersMediator(new RegistersRepository(registersDomainCatalog));
}
