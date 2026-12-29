import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { getProposalVotes } from 'src/services/governance-cache-sdk';
import { getEnsName } from 'src/utils/ensClient';

import { useGovernanceVotersSplit } from '../useGovernanceCache';

jest.mock('src/services/governance-cache-sdk', () => ({ getProposalVotes: jest.fn() }));
jest.mock('src/store/root', () => ({ useRootStore: jest.fn() }));
jest.mock('src/utils/ensClient', () => ({ getEnsName: jest.fn() }));

const ALICE = '0x00000000000000000000000000000000000000A1';
const BOB = '0x00000000000000000000000000000000000000b2';
const CAROL = '0x00000000000000000000000000000000000000C3';

const mockVotes = (voters: string[]) =>
  (getProposalVotes as jest.Mock).mockImplementation(async (_id: string, support: boolean) =>
    support ? voters.map((voter) => ({ voter, support, votingPower: '1000000000000000000' })) : []
  );

const renderVoters = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useGovernanceVotersSplit(1), { wrapper });
};

const namesOf = (result: ReturnType<typeof renderVoters>['result']) =>
  Object.fromEntries(result.current.yaeVotes.map((vote) => [vote.voter, vote.ensName]));

it('shows the other names while one lookup never answers', async () => {
  mockVotes([ALICE, BOB, CAROL]);
  (getEnsName as jest.Mock).mockImplementation((address: string) => {
    if (address === ALICE) return new Promise(() => undefined);
    return Promise.resolve(address === BOB ? 'bob.eth' : null);
  });

  const { result } = renderVoters();

  await waitFor(() =>
    expect(namesOf(result)).toEqual({ [ALICE]: undefined, [BOB]: 'bob.eth', [CAROL]: undefined })
  );
});

it('retries a failed lookup', async () => {
  mockVotes([ALICE]);
  (getEnsName as jest.Mock)
    .mockRejectedValueOnce(new Error('RPC unreachable'))
    .mockResolvedValue('alice.eth');

  const { result } = renderVoters();

  await waitFor(() => expect(namesOf(result)).toEqual({ [ALICE]: 'alice.eth' }));
});
