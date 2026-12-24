import {
  type Address,
  type Chain,
  type PublicClient,
  createPublicClient,
  http,
  isAddress,
} from 'viem';
import { mainnet } from 'viem/chains';
import { normalize } from 'viem/ens';

import { getNetworkConfig } from './marketsAndNetworksConfig';
import { tFetch } from './tFetch';

let ensPublicClient: PublicClient | undefined;

const getEnsPublicClient = (): PublicClient => {
  if (!ensPublicClient) {
    const { publicJsonRPCUrl } = getNetworkConfig(mainnet.id);
    ensPublicClient = createPublicClient({
      transport: http(publicJsonRPCUrl[0]),
      chain: mainnet as Chain,
      // Aggregate concurrent lookups (e.g. a page of governance voters) into few RPC requests
      batch: { multicall: { batchSize: 8_192 } },
    });
  }
  return ensPublicClient;
};

export const lookupEnsName = async (address: string): Promise<string | null> => {
  if (!isAddress(address)) return null;

  try {
    const name = await getEnsPublicClient().getEnsName({
      address,
    });
    return name ?? null;
  } catch (error) {
    console.error('ENS name lookup error', error);
    return null;
  }
};

export const resolveEnsAddress = async (name: string): Promise<Address | null> => {
  let normalizedName: string;
  try {
    normalizedName = normalize(name);
  } catch {
    return null;
  }

  try {
    const address = await getEnsPublicClient().getEnsAddress({
      name: normalizedName,
    });
    return address ?? null;
  } catch (error) {
    console.error('ENS address lookup error', error);
    return null;
  }
};

export const getEnsAvatar = async (name: string): Promise<string | undefined> => {
  try {
    const image = `https://metadata.ens.domains/mainnet/avatar/${name}/`;
    await tFetch<never>(image, { method: 'HEAD' });
    return image;
  } catch (error) {
    console.error('ENS avatar lookup error', error);
  }
};
