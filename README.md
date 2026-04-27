# gcinside-abuse-worker

비동기 abuse 분석 worker.

## 역할

- Queue 에서 `AbuseEventEnvelope` 소비
- PostgreSQL 에 분석 결과 영속화 (현재는 in-memory store; PG adapter 교체 가능)
- Redis reputation/cache 갱신 placeholder
- Object Storage 에 feature snapshot/export 저장 placeholder
- suspicious subjects 집계 (`flushSuspiciousQueue`)
- temporary block 만료 (`expireBlocks` 주기 잡)
- repeated content cluster 카운트 (`recordContentHash`)

Queue / Store 는 모두 interface 로 분리되어 있고, 기본 어댑터는 in-memory 입니다. 실제 SQS/Kafka/NATS, Postgres/Redis 어댑터로 교체 가능합니다 (`src/queue/index.ts`, `src/store/types.ts`).

## 실행

```bash
npm install
npm run dev
```

`QUEUE_URL=memory://` 가 기본값입니다 — 같은 Node 프로세스에서 producer (메인 앱) 와 consumer (이 워커) 가 공유 메모리 큐를 쓰는 모드입니다. 프로덕션에서는 SQS/Redis Streams/Kafka URL 을 넣고 어댑터를 추가합니다.

## 검증

```bash
npm install
npm run typecheck
npm run test
```

## 환경변수

| 변수 | 설명 | 기본값 |
|---|---|---|
| `QUEUE_URL` | `memory://` 또는 미래의 sqs/redis/kafka URL | `memory://` |
| `QUEUE_TOPIC` | 큐 토픽 | `gcinside.abuse.events` |
| `DATABASE_URL` | PG URL (PG adapter 추가 시) | (없음) |
| `REDIS_URL` | Redis URL (Redis adapter 추가 시) | (없음) |
| `OBJECT_STORAGE_URL` | feature snapshot 저장소 | (없음) |
| `WORKER_CONCURRENCY` | 동시 핸들러 수 | 4 |
| `TEMP_BLOCK_SCAN_INTERVAL_MS` | 만료 스캔 주기 | 60000 |
| `LOG_LEVEL` | `debug | info | warn | error` | `info` |

## note

- 핸들러 실패는 로깅하고 다음 메시지로 진행 (현재 어댑터에 dead-letter queue 가 없어 placeholder). 실제 어댑터 도입 시 nack/retry 로직을 함께 구현.
- 메인 앱과 같은 process 안에서 동작시키려면 `gcinside-app` 의 audit sink 가 `memoryQueue.publish` 로 publish 하도록 wiring 하면 됩니다 — `gcinside-app/src/lib/abuse/audit/index.ts` 의 `setAuditSinks` 참고.
