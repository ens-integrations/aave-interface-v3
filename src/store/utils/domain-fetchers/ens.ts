import { DomainType, WalletDomain } from 'src/store/walletDomains';
import { getEnsAvatar, lookupEnsName } from 'src/utils/ensClient';

export const getEnsDomain = async (address: string): Promise<WalletDomain | null> => {
  const name = await lookupEnsName(address);
  if (!name) return null;
  const avatar = await getEnsAvatar(name);
  return { name, avatar, type: DomainType.ENS };
};
