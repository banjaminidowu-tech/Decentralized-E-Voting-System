(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-VOTER-ID u101)
(define-constant ERR-INVALID-ELECTION-ID u102)
(define-constant ERR-INVALID-VOTE u103)
(define-constant ERR-INVALID-PROOF u104)
(define-constant ERR-ELECTION-NOT-ACTIVE u105)
(define-constant ERR-ALREADY-VOTED u106)
(define-constant ERR-VOTER-NOT-REGISTERED u107)
(define-constant ERR-PROOF-VERIFICATION-FAILED u108)
(define-constant ERR-INVALID-BALLOT-TEMPLATE u109)
(define-constant ERR-INVALID-ENCRYPTED-VOTE u110)
(define-constant ERR-INVALID-TOKEN-ID u111)
(define-constant ERR-ELECTION-ENDED u112)
(define-constant ERR-INVALID-STATUS u113)
(define-constant ERR-MAX-VOTES-EXCEEDED u114)
(define-constant ERR-INVALID-THRESHOLD u115)
(define-constant ERR-INVALID-PARAM u116)
(define-constant ERR-AUDIT-NOT-ALLOWED u117)
(define-constant ERR-LOG-FAILED u118)
(define-constant ERR-AGGREGATION-FAILED u119)
(define-constant ERR-INVALID-CALLER u120)

(define-trait voter-registry-trait
  (
    (get-voter-status (principal uint) (response bool uint))
    (mark-as-voted (principal uint) (response bool uint))
    (get-voter-token (principal) (response uint uint))
  )
)

(define-trait election-factory-trait
  (
    (get-election-status (uint) (response bool uint))
    (get-election-details (uint) (response {start: uint, end: uint, active: bool} uint))
  )
)

(define-trait zk-proof-verifier-trait
  (
    (verify-proof (buff 256 buff 32) (response bool uint))
  )
)

(define-trait ballot-template-trait
  (
    (validate-vote (uint buff 128) (response bool uint))
  )
)

(define-trait tally-aggregator-trait
  (
    (add-vote (uint buff 128) (response bool uint))
  )
)

(define-trait audit-trail-trait
  (
    (log-action (uint principal buff 64 uint) (response bool uint))
  )
)

(define-data-var voter-registry-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var election-factory-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var zk-proof-verifier-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var ballot-template-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var tally-aggregator-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var audit-trail-contract principal 'SP000000000000000000002Q6VF78)
(define-data-var max-votes-per-election uint u10000)
(define-data-var vote-threshold uint u1)
(define-data-var contract-owner principal tx-sender)

(define-map voted-voters {election-id: uint, voter: principal} bool)
(define-map vote-counts uint uint)
(define-map encrypted-votes {election-id: uint, index: uint} buff 128)
(define-map proof-logs {election-id: uint, voter: principal} buff 256)

(define-read-only (get-vote-count (election-id uint))
  (map-get? vote-counts election-id)
)

(define-read-only (has-voted (election-id uint) (voter principal))
  (default-to false (map-get? voted-voters {election-id: election-id, voter: voter}))
)

(define-read-only (get-encrypted-vote (election-id uint) (index uint))
  (map-get? encrypted-votes {election-id: election-id, index: index})
)

(define-private (validate-voter (voter principal) (election-id uint))
  (let ((registry (as-contract (contract-call? .voter-registry-trait get-voter-status voter election-id))))
    (unwrap! registry (err ERR-VOTER-NOT-REGISTERED))
  )
)

(define-private (validate-election-active (election-id uint))
  (let ((factory (as-contract (contract-call? .election-factory-trait get-election-status election-id))))
    (asserts! (unwrap! factory false) (err ERR-ELECTION-NOT-ACTIVE))
    (ok true)
  )
)

(define-private (validate-proof (proof buff 256) (public-input buff 32))
  (let ((verifier (as-contract (contract-call? .zk-proof-verifier-trait verify-proof proof public-input))))
    (asserts! (unwrap! verifier false) (err ERR-PROOF-VERIFICATION-FAILED))
    (ok true)
  )
)

(define-private (validate-ballot (election-id uint) (encrypted-vote buff 128))
  (let ((template (as-contract (contract-call? .ballot-template-trait validate-vote election-id encrypted-vote))))
    (asserts! (unwrap! template false) (err ERR-INVALID-BALLOT-TEMPLATE))
    (ok true)
  )
)

(define-private (log-vote-action (election-id uint) (voter principal) (action buff 64))
  (let ((audit (as-contract (contract-call? .audit-trail-trait log-action election-id voter action block-height))))
    (asserts! (unwrap! audit false) (err ERR-LOG-FAILED))
    (ok true)
  )
)

(define-private (aggregate-vote (election-id uint) (encrypted-vote buff 128))
  (let ((aggregator (as-contract (contract-call? .tally-aggregator-trait add-vote election-id encrypted-vote))))
    (asserts! (unwrap! aggregator false) (err ERR-AGGREGATION-FAILED))
    (ok true)
  )
)

(define-private (mark-voted (voter principal) (election-id uint))
  (let ((registry (as-contract (contract-call? .voter-registry-trait mark-as-voted voter election-id))))
    (asserts! (unwrap! registry false) (err ERR-NOT-AUTHORIZED))
    (ok true)
  )
)

(define-public (cast-vote (election-id uint) (encrypted-vote buff 128) (proof buff 256) (public-input buff 32) (token-id uint))
  (let ((voter tx-sender)
        (current-count (default-to u0 (map-get? vote-counts election-id))))
    (asserts! (is-eq tx-sender voter) (err ERR-INVALID-CALLER))
    (try! (validate-election-active election-id))
    (asserts! (not (has-voted election-id voter)) (err ERR-ALREADY-VOTED))
    (try! (validate-voter voter election-id))
    (try! (validate-proof proof public-input))
    (try! (validate-ballot election-id encrypted-vote))
    (asserts! (< current-count (var-get max-votes-per-election)) (err ERR-MAX-VOTES-EXCEEDED))
    (map-set voted-voters {election-id: election-id, voter: voter} true)
    (map-set encrypted-votes {election-id: election-id, index: current-count} encrypted-vote)
    (map-set proof-logs {election-id: election-id, voter: voter} proof)
    (map-set vote-counts election-id (+ current-count u1))
    (try! (aggregate-vote election-id encrypted-vote))
    (try! (log-vote-action election-id voter "vote-cast"))
    (try! (mark-voted voter election-id))
    (print { event: "vote-cast", election-id: election-id, voter: voter })
    (ok true)
  )
)

(define-public (set-voter-registry (new-registry principal))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (var-set voter-registry-contract new-registry)
    (ok true)
  )
)

(define-public (set-election-factory (new-factory principal))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (var-set election-factory-contract new-factory)
    (ok true)
  )
)

(define-public (set-zk-verifier (new-verifier principal))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (var-set zk-proof-verifier-contract new-verifier)
    (ok true)
  )
)

(define-public (set-ballot-template (new-template principal))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (var-set ballot-template-contract new-template)
    (ok true)
  )
)

(define-public (set-tally-aggregator (new-aggregator principal))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (var-set tally-aggregator-contract new-aggregator)
    (ok true)
  )
)

(define-public (set-audit-trail (new-audit principal))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (var-set audit-trail-contract new-audit)
    (ok true)
  )
)

(define-public (set-max-votes (new-max uint))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (asserts! (> new-max u0) (err ERR-INVALID-PARAM))
    (var-set max-votes-per-election new-max)
    (ok true)
  )
)

(define-public (set-vote-threshold (new-threshold uint))
  (begin
    (asserts! (is-eq tx-sender (var-get contract-owner)) (err ERR-NOT-AUTHORIZED))
    (asserts! (> new-threshold u0) (err ERR-INVALID-THRESHOLD))
    (var-set vote-threshold new-threshold)
    (ok true)
  )
)