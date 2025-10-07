import { describe, it, expect, beforeEach } from "vitest";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_VOTER_ID = 101;
const ERR_INVALID_ELECTION_ID = 102;
const ERR_INVALID_VOTE = 103;
const ERR_INVALID_PROOF = 104;
const ERR_ELECTION_NOT_ACTIVE = 105;
const ERR_ALREADY_VOTED = 106;
const ERR_VOTER_NOT_REGISTERED = 107;
const ERR_PROOF_VERIFICATION_FAILED = 108;
const ERR_INVALID_BALLOT_TEMPLATE = 109;
const ERR_INVALID_ENCRYPTED_VOTE = 110;
const ERR_INVALID_TOKEN_ID = 111;
const ERR_ELECTION_ENDED = 112;
const ERR_INVALID_STATUS = 113;
const ERR_MAX_VOTES_EXCEEDED = 114;
const ERR_INVALID_THRESHOLD = 115;
const ERR_INVALID_PARAM = 116;
const ERR_AUDIT_NOT_ALLOWED = 117;
const ERR_LOG_FAILED = 118;
const ERR_AGGREGATION_FAILED = 119;
const ERR_INVALID_CALLER = 120;

interface Result<T> {
  ok: boolean;
  value: T;
}

class VotingBoothMock {
  state: {
    votedVoters: Map<string, boolean>;
    voteCounts: Map<number, number>;
    encryptedVotes: Map<string, Uint8Array>;
    proofLogs: Map<string, Uint8Array>;
    voterRegistryContract: string;
    electionFactoryContract: string;
    zkProofVerifierContract: string;
    ballotTemplateContract: string;
    tallyAggregatorContract: string;
    auditTrailContract: string;
    maxVotesPerElection: number;
    voteThreshold: number;
    contractOwner: string;
  } = {
    votedVoters: new Map(),
    voteCounts: new Map(),
    encryptedVotes: new Map(),
    proofLogs: new Map(),
    voterRegistryContract: "SP000000000000000000002Q6VF78",
    electionFactoryContract: "SP000000000000000000002Q6VF78",
    zkProofVerifierContract: "SP000000000000000000002Q6VF78",
    ballotTemplateContract: "SP000000000000000000002Q6VF78",
    tallyAggregatorContract: "SP000000000000000000002Q6VF78",
    auditTrailContract: "SP000000000000000000002Q6VF78",
    maxVotesPerElection: 10000,
    voteThreshold: 1,
    contractOwner: "ST1OWNER",
  };
  caller: string = "ST1VOTER";
  blockHeight: number = 100;
  logs: Array<{ event: string; electionId: number; voter: string }> = [];
  aggregates: Array<{ electionId: number; encryptedVote: Uint8Array }> = [];
  marks: Array<{ voter: string; electionId: number }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      votedVoters: new Map(),
      voteCounts: new Map(),
      encryptedVotes: new Map(),
      proofLogs: new Map(),
      voterRegistryContract: "SP000000000000000000002Q6VF78",
      electionFactoryContract: "SP000000000000000000002Q6VF78",
      zkProofVerifierContract: "SP000000000000000000002Q6VF78",
      ballotTemplateContract: "SP000000000000000000002Q6VF78",
      tallyAggregatorContract: "SP000000000000000000002Q6VF78",
      auditTrailContract: "SP000000000000000000002Q6VF78",
      maxVotesPerElection: 10000,
      voteThreshold: 1,
      contractOwner: "ST1OWNER",
    };
    this.caller = "ST1VOTER";
    this.blockHeight = 100;
    this.logs = [];
    this.aggregates = [];
    this.marks = [];
  }

  private getVotedKey(electionId: number, voter: string): string {
    return `${electionId}-${voter}`;
  }

  private getEncryptedKey(electionId: number, index: number): string {
    return `${electionId}-${index}`;
  }

  private getProofKey(electionId: number, voter: string): string {
    return `${electionId}-${voter}`;
  }

  getVoteCount(electionId: number): number | undefined {
    return this.state.voteCounts.get(electionId);
  }

  hasVoted(electionId: number, voter: string): boolean {
    return this.state.votedVoters.get(this.getVotedKey(electionId, voter)) ?? false;
  }

  getEncryptedVote(electionId: number, index: number): Uint8Array | undefined {
    return this.state.encryptedVotes.get(this.getEncryptedKey(electionId, index));
  }

  private validateVoter(voter: string, electionId: number): Result<boolean> {
    return { ok: true, value: true };
  }

  private validateElectionActive(electionId: number): Result<boolean> {
    return { ok: true, value: true };
  }

  private validateProof(proof: Uint8Array, publicInput: Uint8Array): Result<boolean> {
    return { ok: true, value: true };
  }

  private validateBallot(electionId: number, encryptedVote: Uint8Array): Result<boolean> {
    return { ok: true, value: true };
  }

  private logVoteAction(electionId: number, voter: string, action: string): Result<boolean> {
    this.logs.push({ event: action, electionId, voter });
    return { ok: true, value: true };
  }

  private aggregateVote(electionId: number, encryptedVote: Uint8Array): Result<boolean> {
    this.aggregates.push({ electionId, encryptedVote });
    return { ok: true, value: true };
  }

  private markVoted(voter: string, electionId: number): Result<boolean> {
    this.marks.push({ voter, electionId });
    return { ok: true, value: true };
  }

  castVote(
    electionId: number,
    encryptedVote: Uint8Array,
    proof: Uint8Array,
    publicInput: Uint8Array,
    tokenId: number
  ): Result<boolean> {
    const voter = this.caller;
    if (this.caller !== voter) return { ok: false, value: ERR_INVALID_CALLER };
    const validateElection = this.validateElectionActive(electionId);
    if (!validateElection.ok) return { ok: false, value: ERR_ELECTION_NOT_ACTIVE };
    if (this.hasVoted(electionId, voter)) return { ok: false, value: ERR_ALREADY_VOTED };
    const validateVoterRes = this.validateVoter(voter, electionId);
    if (!validateVoterRes.ok) return { ok: false, value: ERR_VOTER_NOT_REGISTERED };
    const validateProofRes = this.validateProof(proof, publicInput);
    if (!validateProofRes.ok) return { ok: false, value: ERR_PROOF_VERIFICATION_FAILED };
    const validateBallotRes = this.validateBallot(electionId, encryptedVote);
    if (!validateBallotRes.ok) return { ok: false, value: ERR_INVALID_BALLOT_TEMPLATE };
    const currentCount = this.state.voteCounts.get(electionId) ?? 0;
    if (currentCount >= this.state.maxVotesPerElection) return { ok: false, value: ERR_MAX_VOTES_EXCEEDED };
    this.state.votedVoters.set(this.getVotedKey(electionId, voter), true);
    this.state.encryptedVotes.set(this.getEncryptedKey(electionId, currentCount), encryptedVote);
    this.state.proofLogs.set(this.getProofKey(electionId, voter), proof);
    this.state.voteCounts.set(electionId, currentCount + 1);
    const aggregateRes = this.aggregateVote(electionId, encryptedVote);
    if (!aggregateRes.ok) return { ok: false, value: ERR_AGGREGATION_FAILED };
    const logRes = this.logVoteAction(electionId, voter, "vote-cast");
    if (!logRes.ok) return { ok: false, value: ERR_LOG_FAILED };
    const markRes = this.markVoted(voter, electionId);
    if (!markRes.ok) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.logs.push({ event: "vote-cast", electionId, voter });
    return { ok: true, value: true };
  }

  setVoterRegistry(newRegistry: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.voterRegistryContract = newRegistry;
    return { ok: true, value: true };
  }

  setElectionFactory(newFactory: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.electionFactoryContract = newFactory;
    return { ok: true, value: true };
  }

  setZkVerifier(newVerifier: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.zkProofVerifierContract = newVerifier;
    return { ok: true, value: true };
  }

  setBallotTemplate(newTemplate: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.ballotTemplateContract = newTemplate;
    return { ok: true, value: true };
  }

  setTallyAggregator(newAggregator: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.tallyAggregatorContract = newAggregator;
    return { ok: true, value: true };
  }

  setAuditTrail(newAudit: string): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.auditTrailContract = newAudit;
    return { ok: true, value: true };
  }

  setMaxVotes(newMax: number): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMax <= 0) return { ok: false, value: ERR_INVALID_PARAM };
    this.state.maxVotesPerElection = newMax;
    return { ok: true, value: true };
  }

  setVoteThreshold(newThreshold: number): Result<boolean> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newThreshold <= 0) return { ok: false, value: ERR_INVALID_THRESHOLD };
    this.state.voteThreshold = newThreshold;
    return { ok: true, value: true };
  }
}

describe("VotingBooth", () => {
  let contract: VotingBoothMock;

  beforeEach(() => {
    contract = new VotingBoothMock();
    contract.reset();
  });

  it("casts a vote successfully", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.hasVoted(1, "ST1VOTER")).toBe(true);
    expect(contract.getVoteCount(1)).toBe(1);
    expect(contract.getEncryptedVote(1, 0)).toEqual(encryptedVote);
    expect(contract.logs.length).toBe(2);
    expect(contract.aggregates.length).toBe(1);
    expect(contract.marks.length).toBe(1);
  });

  it("rejects vote if already voted", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.castVote(1, encryptedVote, proof, publicInput, 10);
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALREADY_VOTED);
  });

  it("rejects vote if election not active", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.validateElectionActive = () => ({ ok: false, value: false });
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ELECTION_NOT_ACTIVE);
  });

  it("rejects vote if voter not registered", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.validateVoter = () => ({ ok: false, value: false });
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VOTER_NOT_REGISTERED);
  });

  it("rejects vote if proof verification fails", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.validateProof = () => ({ ok: false, value: false });
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PROOF_VERIFICATION_FAILED);
  });

  it("rejects vote if ballot invalid", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.validateBallot = () => ({ ok: false, value: false });
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_BALLOT_TEMPLATE);
  });

  it("rejects vote if max votes exceeded", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.state.maxVotesPerElection = 0;
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_VOTES_EXCEEDED);
  });

  it("rejects vote if aggregation fails", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.aggregateVote = () => ({ ok: false, value: false });
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AGGREGATION_FAILED);
  });

  it("rejects vote if log fails", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.logVoteAction = () => ({ ok: false, value: false });
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_LOG_FAILED);
  });

  it("rejects vote if mark voted fails", () => {
    const encryptedVote = new Uint8Array([1, 2, 3]);
    const proof = new Uint8Array([4, 5, 6]);
    const publicInput = new Uint8Array([7, 8, 9]);
    contract.markVoted = () => ({ ok: false, value: false });
    const result = contract.castVote(1, encryptedVote, proof, publicInput, 10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets voter registry successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setVoterRegistry("ST2NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.voterRegistryContract).toBe("ST2NEW");
  });

  it("rejects set voter registry if not owner", () => {
    const result = contract.setVoterRegistry("ST2NEW");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets election factory successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setElectionFactory("ST2NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.electionFactoryContract).toBe("ST2NEW");
  });

  it("sets zk verifier successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setZkVerifier("ST2NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.zkProofVerifierContract).toBe("ST2NEW");
  });

  it("sets ballot template successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setBallotTemplate("ST2NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.ballotTemplateContract).toBe("ST2NEW");
  });

  it("sets tally aggregator successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setTallyAggregator("ST2NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.tallyAggregatorContract).toBe("ST2NEW");
  });

  it("sets audit trail successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setAuditTrail("ST2NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.auditTrailContract).toBe("ST2NEW");
  });

  it("sets max votes successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setMaxVotes(20000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.maxVotesPerElection).toBe(20000);
  });

  it("rejects set max votes if invalid", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setMaxVotes(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_PARAM);
  });

  it("sets vote threshold successfully", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setVoteThreshold(2);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.voteThreshold).toBe(2);
  });

  it("rejects set vote threshold if invalid", () => {
    contract.caller = "ST1OWNER";
    const result = contract.setVoteThreshold(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_THRESHOLD);
  });
});