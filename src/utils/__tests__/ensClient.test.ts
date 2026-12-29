/**
 * @jest-environment node
 */
import { encodeAbiParameters, encodeFunctionResult, multicall3Abi, parseAbiParameters } from 'viem';

import { getEnsName, lookupEnsName } from '../ensClient';

jest.mock('../marketsAndNetworksConfig', () => ({
  getNetworkConfig: () => ({ publicJsonRPCUrl: ['https://rpc-1.test', 'https://rpc-2.test'] }),
}));

const VOTER = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

/** Response to a batched reverse lookup that finds the given name. */
const reverseLookupResponse = (name: string) => {
  const returnData = encodeAbiParameters(parseAbiParameters('string, address, address'), [
    name,
    VOTER,
    VOTER,
  ]);
  const result = encodeFunctionResult({
    abi: multicall3Abi,
    functionName: 'aggregate3',
    result: [{ success: true, returnData }],
  });
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result }), {
    headers: { 'Content-Type': 'application/json' },
  });
};

const originalFetch = global.fetch;
const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

it('uses the next RPC when the first one is down', async () => {
  fetchMock.mockImplementation(async (url: string) => {
    if (url.startsWith('https://rpc-1.test')) throw new Error('RPC unreachable');
    return reverseLookupResponse('voter.eth');
  });

  await expect(getEnsName(VOTER)).resolves.toBe('voter.eth');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('getEnsName throws when every RPC is down', async () => {
  fetchMock.mockRejectedValue(new Error('RPC unreachable'));

  await expect(getEnsName(VOTER)).rejects.toThrow('RPC unreachable');
});

it('lookupEnsName logs the error and returns null when every RPC is down', async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  fetchMock.mockRejectedValue(new Error('RPC unreachable'));

  await expect(lookupEnsName(VOTER)).resolves.toBeNull();
  expect(consoleError).toHaveBeenCalledWith('ENS name lookup error', expect.any(Error));
});
