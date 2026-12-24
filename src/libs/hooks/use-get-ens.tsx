import { blo } from 'blo';
import { useEffect, useState } from 'react';
import { getEnsAvatar, lookupEnsName } from 'src/utils/ensClient';

interface EnsResponse {
  name?: string;
  avatar?: string;
}

const useGetEns = (address: string): EnsResponse => {
  const [ensName, setEnsName] = useState<string | undefined>(undefined);
  const [ensAvatar, setEnsAvatar] = useState<string | undefined>(undefined);

  const getName = async (address: string) => {
    try {
      const name = await lookupEnsName(address);
      setEnsName(name ?? undefined);
    } catch (error) {
      console.error('ENS name lookup error', error);
    }
  };

  const getAvatar = async (name: string) => {
    const avatar = await getEnsAvatar(name);
    if (avatar) setEnsAvatar(avatar);
  };

  useEffect(() => {
    if (address) {
      setEnsAvatar(blo(address as `0x${string}`));
      getName(address);
    } else {
      setEnsName(undefined);
    }
  }, [address]);

  useEffect(() => {
    if (ensName) {
      getAvatar(ensName);
    }
  }, [ensName]);

  return { name: ensName, avatar: ensAvatar };
};

export default useGetEns;
