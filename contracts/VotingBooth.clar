(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-ELECTION-ID u101)
(define-constant ERR-INVALID-VOTER-ID u102)
(define-constant ERR-INVALID-PROOF u103)
(define-constant ERR-VOTE-ALREADY-CAST u104)
(define-constant ERR-ELECTION-NOT-ACTIVE u105)
(define-constant ERR-INVALID-BALLOT u106)
(define-constant ERR-INVALID-TOKEN u107)
(define-constant ERR-PROOF-VERIFICATION-FAILED u108)
(define-constant ERR-INVALID-ENCRYPTED-VOTE u109)
(define-constant ERR-ELECTION-NOT-FOUND u110)
(define-constant ERR-VOTER-NOT-REGISTERED u111)
(define-constant ERR-INVALID-TIMESTAMP u112)
(define-constant ERR-INVALID-VOTING-THRESHOLD u113)
(define-constant ERR-INVALID-GRACE-PERIOD u114)
(define-constant ERR-MAX-VOTES-EXCEEDED u115)
(define-constant ERR-INVALID-OPTION u116)
(define-constant ERR-INVALID-STATUS u117)
(define-constant ERR-INVALID-CURRENCY u118)
(define-constant ERR-INVALID-LOCATION u119)
(define-constant ERR-INVALID-UPDATE-PARAM u120)

(define-data-var next-vote-id uint u0)
(define-data-var max-votes-per-election uint u1000000)
(define-data-var voting-fee uint u100)
(define-data-var zk-verifier-contract (optional principal) none)

(define-map elections
  uint
  {
    start-time: uint,
    end-time: uint,
    status: bool,
    threshold: uint,
    grace-period: uint,
    location: (string-utf8 100),
    currency: (string-utf8 20),
    total-votes: uint,
    creator: principal
  }
)

(define-map votes
  { election-id: uint, voter-id: uint }
  {
    encrypted-vote: (buff 256),
    proof: (buff 512),
    timestamp: uint,
    token-id: uint
  }
)

(define-map voter-status
  { election-id: uint, voter-id: uint }
  bool
)

(define-map ballot-options
  uint
  (list 10 (string-utf8 50))
)

(define-read-only (get-election (id uint))
  (map-get? elections id)
)

(define-read-only (get-vote (election-id uint) (voter-id uint))
  (map-get? votes { election-id: election-id, voter-id: voter-id })
)

(define-read-only (has-voted (election-id uint) (voter-id uint))
  (default-to false (map-get? voter-status { election-id: election-id, voter-id: voter-id }))
)

(define-private (validate-election-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-ELECTION-ID))
)

(define-private (validate-voter-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-VOTER-ID))
)

(define-private (validate-proof (proof (buff 512)))
  (if (> (len proof) u0)
      (ok true)
      (err ERR-INVALID-PROOF))
)

(define-private (validate-encrypted-vote (vote (buff 256)))
  (if (> (len vote) u0)
      (ok true)
      (err ERR-INVALID-ENCRYPTED-VOTE))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-voting-threshold (threshold uint))
  (if (and (> threshold u0) (<= threshold u100))
      (ok true)
      (err ERR-INVALID-VOTING-THRESHOLD))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u30)
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-currency (cur (string-utf8 20)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-option (option (string-utf8 50)) (election-id uint))
  (let ((options (default-to (list) (map-get? ballot-options election-id))))
    (if (is-some (index-of options option))
        (ok true)
        (err ERR-INVALID-OPTION)))
)

(define-private (validate-status (status bool))
  (ok true)
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-public (set-zk-verifier-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get zk-verifier-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set zk-verifier-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-max-votes-per-election (new-max uint))
  (begin
    (asserts! (> new-max u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get zk-verifier-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set max-votes-per-election new-max)
    (ok true)
  )
)

(define-public (set-voting-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get zk-verifier-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set voting-fee new-fee)
    (ok true)
  )
)

(define-public (create-election
  (start-time uint)
  (end-time uint)
  (threshold uint)
  (grace-period uint)
  (location (string-utf8 100))
  (currency (string-utf8 20))
  (options (list 10 (string-utf8 50)))
)
  (let ((election-id (+ (var-get next-vote-id) u1)))
    (try! (validate-timestamp start-time))
    (try! (validate-timestamp end-time))
    (try! (validate-voting-threshold threshold))
    (try! (validate-grace-period grace-period))
    (try! (validate-location location))
    (try! (validate-currency currency))
    (asserts! (> end-time start-time) (err ERR-INVALID_TIMESTAMP))
    (map-set elections election-id
      {
        start-time: start-time,
        end-time: end-time,
        status: true,
        threshold: threshold,
        grace-period: grace-period,
        location: location,
        currency: currency,
        total-votes: u0,
        creator: tx-sender
      }
    )
    (map-set ballot-options election-id options)
    (var-set next-vote-id election-id)
    (print { event: "election-created", id: election-id })
    (ok election-id)
  )
)

(define-public (cast-vote
  (election-id uint)
  (voter-id uint)
  (encrypted-vote (buff 256))
  (proof (buff 512))
  (token-id uint)
  (selected-option (string-utf8 50))
)
  (let ((election (unwrap! (map-get? elections election-id) (err ERR-ELECTION-NOT-FOUND)))
        (verifier (unwrap! (var-get zk-verifier-contract) (err ERR-NOT-AUTHORIZED))))
    (try! (validate-election-id election-id))
    (try! (validate-voter-id voter-id))
    (try! (validate-encrypted-vote encrypted-vote))
    (try! (validate-proof proof))
    (try! (validate-option selected-option election-id))
    (asserts! (not (has-voted election-id voter-id)) (err ERR-VOTE-ALREADY-CAST))
    (asserts! (and (>= block-height (get start-time election)) (<= block-height (get end-time election))) (err ERR-ELECTION-NOT-ACTIVE))
    (asserts! (< (get total-votes election) (var-get max-votes-per-election)) (err ERR-MAX-VOTES-EXCEEDED))
    (try! (stx-transfer? (var-get voting-fee) tx-sender verifier))
    (map-set votes { election-id: election-id, voter-id: voter-id }
      {
        encrypted-vote: encrypted-vote,
        proof: proof,
        timestamp: block-height,
        token-id: token-id
      }
    )
    (map-set voter-status { election-id: election-id, voter-id: voter-id } true)
    (map-set elections election-id
      (merge election { total-votes: (+ (get total-votes election) u1) })
    )
    (print { event: "vote-cast", election-id: election-id, voter-id: voter-id })
    (ok true)
  )
)

(define-public (close-election (election-id uint))
  (let ((election (unwrap! (map-get? elections election-id) (err ERR-ELECTION-NOT-FOUND))))
    (asserts! (is-eq (get creator election) tx-sender) (err ERR-NOT-AUTHORIZED))
    (asserts! (> block-height (get end-time election)) (err ERR-ELECTION-NOT-ACTIVE))
    (map-set elections election-id
      (merge election { status: false })
    )
    (print { event: "election-closed", id: election-id })
    (ok true)
  )
)

(define-public (get-total-votes (election-id uint))
  (ok (get total-votes (unwrap! (map-get? elections election-id) (err ERR-ELECTION-NOT-FOUND))))
)

(define-public (verify-vote (election-id uint) (voter-id uint))
  (ok (has-voted election-id voter-id))
)