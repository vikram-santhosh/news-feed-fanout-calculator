const rounds = [
  {
    "name": "Feeds under pressure",
    "walkthrough": {
      "afterQuestion": 0,
      "url": "../#kafka-walkthrough",
      "label": "Would Kafka fix the burst? Watch the 67-second walkthrough."
    },
    "questions": [
      {
        "title": "When one author eats the write budget",
        "prompt": "One post has 20 million eligible followers. You owe 99% of them an entry within 30 seconds and have 100,000 spare writes per second. What do you tell the interviewer?",
        "choices": [
          {
            "level": "No Hire",
            "answer": "Queue the fan-out and acknowledge the author as soon as the broker persists it.",
            "why": "Acknowledging publication is quick, but only 3 million entries can reach feeds before the deadline."
          },
          {
            "level": "Senior",
            "answer": "Reserve 660,000 spare writes per second for this post and keep the push path.",
            "why": "The arithmetic works for one post. Two concurrent bursts compete for that reservation, and the extra capacity has a cost."
          },
          {
            "level": "Staff",
            "answer": "Move this author to read-time merge and load-test readers who follow many such authors.",
            "why": "19.8 million entries take 198 seconds. Pull removes this burst and gives you a specific read-latency test."
          }
        ]
      },
      {
        "title": "A creator crosses the cutoff on Friday",
        "prompt": "You switch a creator from push to pull. Old entries are still in readers’ inboxes, and the creator keeps posting during migration. How do you switch without a visible gap?",
        "choices": [
          {
            "level": "No Hire",
            "answer": "Stop push immediately and enable pull after the backfill job reports completion.",
            "why": "Readers can miss every intervening post until the backfill finishes."
          },
          {
            "level": "Senior",
            "answer": "Briefly pause posts from this creator, drain push, verify the timeline, then switch and resume.",
            "why": "This is a defensible cutover with a simple boundary. The creator pays for it with a publishing interruption."
          },
          {
            "level": "Staff",
            "answer": "Overlap both paths, deduplicate by post ID, and retire push after verifying the pull timeline is caught up.",
            "why": "The overlap covers in-flight writes. Checking a cutover position gives the team a safe point to stop the old path."
          }
        ]
      },
      {
        "title": "One cache shard is melting",
        "prompt": "One immutable post body accounts for almost all cache reads. Its shard is saturated while the rest of the cluster is idle. What do you change?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Move that key to a larger dedicated cache node and monitor its headroom.",
            "why": "Isolation buys capacity and protects neighboring keys. One node still sets the ceiling."
          },
          {
            "level": "No Hire",
            "answer": "Double the shard count and keep one owner per post ID.",
            "why": "The hot ID still maps to one owner regardless of how many empty shards you add."
          },
          {
            "level": "Staff",
            "answer": "Replicate the hot body across serving nodes and coalesce origin fetches when a replica misses.",
            "why": "Replicas spread reads for this one key. Coalescing prevents cold replicas from turning the same burst on the origin."
          }
        ]
      },
      {
        "title": "An old read finishes last",
        "prompt": "A cache fill for version 7 stalls. An edit commits version 8 and refreshes the cache. The old fill resumes. How do you stop it from rolling readers back?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Validate the cached version against the authoritative row on every read.",
            "why": "Readers can reject stale values. The database now participates in every cache hit, which reduces the benefit of caching."
          },
          {
            "level": "No Hire",
            "answer": "Delete the cache key immediately after the edit and let either reader fill it.",
            "why": "The delayed reader can repopulate the empty key with version 7."
          },
          {
            "level": "Staff",
            "answer": "Write immutable versioned values and advance the head only if its stored version is older.",
            "why": "A late fill writes its own version. A monotonic head also prevents a delayed pointer update from undoing the edit."
          }
        ]
      },
      {
        "title": "An unfollow leaves 400 old entries",
        "prompt": "Alice unfollows a creator. The next feed response must exclude their posts, even during a fan-out backlog. Which path do you trust?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Serialize this reader’s writes behind the unfollow, purge those entries, and reject stale fan-out work before resuming.",
            "why": "This can enforce the promise. It adds a per-reader barrier and may stall a busy feed."
          },
          {
            "level": "Staff",
            "answer": "Check the current follow relationship when serving candidates, then refill the page from eligible posts.",
            "why": "The read enforces the immediate promise even when a queued write inserts an old candidate later."
          },
          {
            "level": "No Hire",
            "answer": "Remove the creator from future fan-out jobs and let existing entries expire.",
            "why": "Those 400 entries can still appear after the unfollow has succeeded."
          }
        ]
      }
    ]
  },
  {
    "name": "Search that survives a traffic spike",
    "questions": [
      {
        "title": "Page two repeats yesterday's winner",
        "prompt": "Many people share identical public search results. Ranking scores change between page requests. A reader needs one stable traversal. What should page two carry?",
        "choices": [
          {
            "level": "No Hire",
            "answer": "The latest ranking plus the offset where page one ended.",
            "why": "A score change can move a post across the offset, creating a repeat or an omission."
          },
          {
            "level": "Senior",
            "answer": "A reference to a private, frozen list of ordered result IDs created on page one.",
            "why": "This yields stable results but keeps a separate list per session, giving up much of the sharing."
          },
          {
            "level": "Staff",
            "answer": "A retained ranking snapshot ID and a continuation boundary with a unique tie-breaker.",
            "why": "The snapshot freezes membership and scores. The tie-breaker makes equal scores traversable without duplication."
          }
        ]
      },
      {
        "title": "Private results sneak into a shared cache",
        "prompt": "Your public search endpoint gets excellent CDN hits. Product adds private group results for signed-in users. Which responses can still share a cache key?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Bypass the shared response cache for every signed-in request and filter at the origin.",
            "why": "This preserves access control but discards shared work even when most candidates are public."
          },
          {
            "level": "Staff",
            "answer": "Keep public candidates shared and merge authorized private candidates separately on each request.",
            "why": "The boundary matches who can see the data. Check access before returning the combined result."
          },
          {
            "level": "No Hire",
            "answer": "Keep the shared full-response key and add the language and group count to it.",
            "why": "Two users can have the same group count and different memberships. One can receive another group’s results."
          }
        ]
      },
      {
        "title": "Both words appear, but the phrase doesn't",
        "prompt": "Readers want the exact phrase “paper plane.” Intersecting the two term lists returns a post about a paper ticket for a plane. Queries are skewed toward a few popular phrases. What do you choose?",
        "choices": [
          {
            "level": "Staff",
            "answer": "Index frequent adjacent pairs and verify word positions for the rest.",
            "why": "Popular phrases get a short lookup. Position checks preserve exactness for the long tail without indexing every possible pair."
          },
          {
            "level": "No Hire",
            "answer": "Return the intersection after sorting by the distance between post timestamps.",
            "why": "Timestamp order says nothing about whether the two words were adjacent inside a post."
          },
          {
            "level": "Senior",
            "answer": "Intersect term lists and verify adjacency in every candidate before returning it.",
            "why": "This is exact and simple. A common pair of terms can produce a large candidate set to verify repeatedly."
          }
        ]
      },
      {
        "title": "Ten thousand likes, one ranking change",
        "prompt": "A viral post appears under 30 search terms. Exact like totals are stored separately. Search rank can lag by ten seconds. What work belongs on the ranking path?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Batch every affected term’s score updates once a second.",
            "why": "This reduces writes and meets the target, though many terms can still be rewritten for negligible score changes."
          },
          {
            "level": "Staff",
            "answer": "Coalesce per-post updates and flush meaningful score changes with a ten-second maximum wait.",
            "why": "The ranker exploits the freshness budget while the deadline prevents quiet posts from staying stale."
          },
          {
            "level": "No Hire",
            "answer": "Flush only when a post doubles its previous like count.",
            "why": "A large post can change rank materially and then sit below the doubling threshold beyond the allowed lag."
          }
        ]
      },
      {
        "title": "The final whistle expires one cache key",
        "prompt": "A popular public query expires across 50 edge locations at once. Results may be five seconds stale. The origin can rebuild the result once per interval. What happens on the next miss?",
        "choices": [
          {
            "level": "No Hire",
            "answer": "Have each edge elect one local refresher and simultaneously fetch the result.",
            "why": "Local coalescing still lets 50 refreshes through to an origin budgeted for one."
          },
          {
            "level": "Staff",
            "answer": "Serve briefly stale results while a shared shield collapses refreshes by query key.",
            "why": "The stale window covers rebuild latency, and the shared shield limits work across edges."
          },
          {
            "level": "Senior",
            "answer": "Send all misses through a single shared in-flight refresh and make readers wait for it.",
            "why": "The origin does one rebuild and returns fresh results. Every waiting reader pays its latency even though some staleness is acceptable."
          }
        ]
      }
    ]
  },
  {
    "name": "Chat and live delivery",
    "slug": "chat",
    "walkthrough": {
      "afterQuestion": 1,
      "url": "../offline-chat-delivery/",
      "label": "See how the sleeping laptop catches up, message by message."
    },
    "questions": [
      {
        "title": "One tick while the recipient sleeps",
        "prompt": "Chen is offline. One tick promises Dana that her send will survive a chat-server restart. What event earns it, and what can the client safely infer?",
        "choices": [
          {
            "level": "Staff",
            "answer": "A durable message commit earns one tick. Record delivery separately when Chen’s device confirms receipt.",
            "why": "The two events let the UI distinguish service acceptance from device delivery, even across a disconnect."
          },
          {
            "level": "Senior",
            "answer": "Wait for a durable commit and Chen’s device receipt before showing any tick.",
            "why": "This is conservative about data loss, but Dana can wait hours to learn that the system already accepted her message."
          },
          {
            "level": "No Hire",
            "answer": "Show one tick when the gateway puts the message on an in-memory send queue.",
            "why": "A restart can erase the only copy after the UI has promised durability."
          }
        ]
      },
      {
        "title": "Phone caught up, laptop still asleep",
        "prompt": "Chen has two devices. His phone has stored message 42, while his laptop last saw 38. Each device must recover its own missing history. What do you persist?",
        "choices": [
          {
            "level": "Staff",
            "answer": "A per-device conversation cursor with shared message history and bounded retention.",
            "why": "The laptop resumes after 38. A shared history avoids copying the full payload for every idle device; retention needs a recovery policy."
          },
          {
            "level": "No Hire",
            "answer": "One user-level cursor set to the greatest position reported by either device.",
            "why": "The phone moves the cursor to 42, so the laptop can permanently skip 39 through 42."
          },
          {
            "level": "Senior",
            "answer": "A separate durable inbox of pending messages for each device.",
            "why": "Each device catches up correctly. Storage and cleanup grow with the number of offline devices."
          }
        ]
      },
      {
        "title": "Whose clock orders the reply?",
        "prompt": "Two phones have skewed clocks. Their messages reach different gateways. Everyone must see one ordering within this conversation; unrelated conversations can proceed independently. Where do you order sends?",
        "choices": [
          {
            "level": "Senior",
            "answer": "At one durable global sequencer for all conversations.",
            "why": "This can establish a common order, but an unrelated room now shares latency, capacity, and failure dependencies."
          },
          {
            "level": "No Hire",
            "answer": "At each receiving client, using local arrival time to break equal sender timestamps.",
            "why": "Different gateways and devices can observe different arrival orders and display different histories."
          },
          {
            "level": "Staff",
            "answer": "At a sequencer scoped to the conversation, with durable ordering and fenced takeover.",
            "why": "The authority matches the promise. Fencing prevents an old owner from assigning conflicting positions after failover."
          }
        ]
      },
      {
        "title": "A million viewers, a handful of gateways",
        "prompt": "A broker currently emits one copy per live viewer. Many viewers share each delivery gateway. You have enough gateway-to-device bandwidth, but the broker is saturated. Where should copies be made?",
        "choices": [
          {
            "level": "Staff",
            "answer": "Send once per interested gateway and record room membership so each gateway fans out locally.",
            "why": "Broker load follows the number of interested gateways rather than viewers. Membership churn becomes an explicit cost."
          },
          {
            "level": "No Hire",
            "answer": "Add more device sockets to each gateway while keeping one broker transmission per viewer.",
            "why": "The bottleneck still emits the same number of copies."
          },
          {
            "level": "Senior",
            "answer": "Send each room once to every gateway and let gateways without subscribers discard it.",
            "why": "This removes per-viewer broker work and may be fine in a small fleet. Sparse rooms waste capacity across the fleet."
          }
        ]
      },
      {
        "title": "Nobody can read the whole stream",
        "prompt": "A live room receives 2,000 comments per second. The client can usefully show ten. Authors must see their own accepted comments, and moderators need complete history. What do you degrade?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Persist everything, show each viewer the latest ten per second, and fetch the author’s accepted comment by ID.",
            "why": "This can meet the promises. Per-author fetches and repeated selection on the read path add work."
          },
          {
            "level": "No Hire",
            "answer": "Sample before persistence and give moderators the same sampled history.",
            "why": "Comments discarded at ingestion cannot be recovered for a moderation investigation."
          },
          {
            "level": "Staff",
            "answer": "Persist the full stream, send a bounded sample to viewers, and include each author’s own accepted comment.",
            "why": "Viewer delivery fits the display budget while moderation and author feedback keep their separate guarantees."
          }
        ]
      }
    ]
  },
  {
    "name": "Money, ownership, and retries",
    "questions": [
      {
        "title": "Two bids read the same price",
        "prompt": "Two bidders read version 17 and both submit a higher bid. You need a durable winner and an audit trail. Most auctions see little contention. How do you accept bids?",
        "choices": [
          {
            "level": "Staff",
            "answer": "Condition on the current version, append the bid in the same transaction, and re-evaluate a conflict against the new price.",
            "why": "The cheap path suits low contention. A losing request must still qualify against the actual winner."
          },
          {
            "level": "No Hire",
            "answer": "Validate each bid against its earlier read, then let the last database write select the winner.",
            "why": "A later write can replace a higher bid with a lower one based on stale state."
          },
          {
            "level": "Senior",
            "answer": "Take a per-auction database row lock, validate the price, and commit the winner with its audit row.",
            "why": "This is correct and simple. Lock waits consume resources if a popular auction attracts a burst."
          }
        ]
      },
      {
        "title": "The payment provider goes quiet",
        "prompt": "The provider times out after receiving a charge. It supports idempotency keys and lookup by merchant reference. The customer is waiting. What status and recovery path do you choose?",
        "choices": [
          {
            "level": "No Hire",
            "answer": "Mark it failed and retry with a fresh provider key through the backup worker.",
            "why": "The provider may have charged on the original request. A fresh key permits a second charge."
          },
          {
            "level": "Staff",
            "answer": "Return processing, keep the same operation key, and reconcile against provider state until the outcome is known.",
            "why": "A timeout leaves an ambiguous result. The durable pending state gives operations and the customer a recovery path."
          },
          {
            "level": "Senior",
            "answer": "Return processing and route every ambiguous charge to a support queue for provider lookup before resolving it.",
            "why": "This avoids double-charging but manual resolution scales with the incident and slows customer updates."
          }
        ]
      },
      {
        "title": "The worker crashed after sending the invoice",
        "prompt": "A worker creates an invoice, then crashes before marking a scheduled run complete. The downstream invoice API accepts caller-supplied idempotency keys. What should the retry send?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Park ambiguous runs and reconcile with the invoice service by occurrence before any manual retry.",
            "why": "This can prevent duplicates, but it creates an operational queue for a failure the API already handles."
          },
          {
            "level": "Staff",
            "answer": "The original key derived from job ID and scheduled occurrence, reused on every attempt.",
            "why": "The downstream service can return the first invoice. A different scheduled occurrence still gets a distinct identity."
          },
          {
            "level": "No Hire",
            "answer": "A new attempt ID after acquiring the expired worker lease.",
            "why": "The lease controls who runs next. The invoice service sees a fresh operation and can issue a duplicate."
          }
        ]
      },
      {
        "title": "The seat changed owners while payment settled",
        "prompt": "A seat hold expires. Another buyer acquires it. Then the first buyer’s payment succeeds. Which action finalizes the first checkout?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Reject the stale hold, record the paid exception durably, and have support refund it.",
            "why": "Inventory stays correct. Manual compensation adds delay and work during payment incidents."
          },
          {
            "level": "Staff",
            "answer": "Condition the sale on the same unexpired reservation ID; on failure, void or refund the payment through a recoverable workflow.",
            "why": "The delayed payment never transfers someone else’s seat. A recorded compensation can survive another crash."
          },
          {
            "level": "No Hire",
            "answer": "Complete the sale because the provider’s successful payment is the final confirmation.",
            "why": "The first buyer can take a seat already promised to the second buyer."
          }
        ]
      },
      {
        "title": "The winning bid moves backward on screen",
        "prompt": "Spectators can miss or reorder live updates. They need the latest winner quickly, while the durable bid log retains full history. What should the UI consume?",
        "choices": [
          {
            "level": "Senior",
            "answer": "A durable ordered stream with per-viewer cursors and replay before returning to live updates.",
            "why": "This works, but storing and replaying every transition per spectator buys more history than the display needs."
          },
          {
            "level": "Staff",
            "answer": "Versioned snapshots of the winner and price; apply newer versions and fetch current state on reconnect.",
            "why": "A newer snapshot repairs a missed update. The version prevents a late packet from rolling the display back."
          },
          {
            "level": "No Hire",
            "answer": "Unversioned price changes applied in arrival order, including replay after reconnect.",
            "why": "A delayed change can overwrite the current winner or be applied twice."
          }
        ]
      }
    ]
  },
  {
    "name": "Media, storage, and operating limits",
    "questions": [
      {
        "title": "The upload fails at 98 percent",
        "prompt": "A large file upload loses its connection near completion. Users may edit the local file before retrying. How can you resume without silently assembling mixed versions?",
        "choices": [
          {
            "level": "No Hire",
            "answer": "Resume by file name, byte offset, and current file length.",
            "why": "An edit can replace bytes without changing length, leaving a valid-looking file composed of two versions."
          },
          {
            "level": "Senior",
            "answer": "Freeze a local snapshot, restart the whole upload, and verify its full-file digest before publishing.",
            "why": "This is correct and straightforward. A near-complete transfer pays almost the entire bandwidth cost again."
          },
          {
            "level": "Staff",
            "answer": "Bind the upload to an immutable manifest of chunk hashes, verify missing chunks, and publish only a complete manifest.",
            "why": "A retry reuses matching bytes. If the file changes, the manifest detects it before exposing a mixed file."
          }
        ]
      },
      {
        "title": "A fast connection turns slow mid-video",
        "prompt": "A viewer starts on fast Wi-Fi and switches to a slower train connection. Several video renditions have aligned segment boundaries. How do you keep playback going?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Choose a conservative low rendition for the rest of this session once the buffer drops.",
            "why": "This protects playback if that rendition fits. Quality stays low even if the network recovers."
          },
          {
            "level": "No Hire",
            "answer": "Keep the startup rendition and increase the number of parallel requests for its remaining segments.",
            "why": "More requests cannot sustain a media bitrate above the available link capacity."
          },
          {
            "level": "Staff",
            "answer": "Choose each next segment from measured throughput and buffer depth; switch back up cautiously.",
            "why": "The buffer measures immediate stall risk, and conservative upgrades reduce oscillation after a brief speed spike."
          }
        ]
      },
      {
        "title": "A local hit fills caches around the world",
        "prompt": "A video goes viral in one country. Edge space is tight, and most videos have a long tail. Where do you place its bytes?",
        "choices": [
          {
            "level": "No Hire",
            "answer": "Spread different pieces across distant regions and route viewers to whichever region owns each piece.",
            "why": "Local viewers pay cross-region latency and transit even when they repeatedly request the same hot segments."
          },
          {
            "level": "Senior",
            "answer": "Cache it globally for the launch window and evict it using ordinary local replacement policies.",
            "why": "It will serve the hot region quickly, but unpopular copies can displace useful objects elsewhere."
          },
          {
            "level": "Staff",
            "answer": "Promote it at edges where regional demand justifies space; let colder regions fall back to a shared upstream tier.",
            "why": "Placement tracks the actual audience and protects valuable edge space elsewhere."
          }
        ]
      },
      {
        "title": "Two gateways spend the last token",
        "prompt": "A customer has one token left. Two gateways on different machines check the same bucket concurrently. The customer pays for a hard quota. Which design would you ship?",
        "choices": [
          {
            "level": "Senior",
            "answer": "Lock the customer’s database row, check and debit in one transaction, and release before forwarding.",
            "why": "This correctly serializes admission. The extra database traffic and contention may become expensive."
          },
          {
            "level": "Staff",
            "answer": "Atomically refill, check, and debit at the shared bucket owner. Estimate the hot-key cost before rollout.",
            "why": "One decision admits at most one request, and the busiest account sets the capacity requirement for that owner."
          },
          {
            "level": "No Hire",
            "answer": "Read the shared balance, allow if positive, then enqueue an asynchronous decrement.",
            "why": "Both gateways can read one and admit their requests before either debit is visible."
          }
        ]
      },
      {
        "title": "Yesterday’s plays arrive today",
        "prompt": "A mobile batch arrives two minutes late. The public chart promises a fast provisional result; the daily report must include valid late events. Which clock and correction policy do you use?",
        "choices": [
          {
            "level": "Staff",
            "answer": "Bucket by event time, publish provisional results on a watermark, and reconcile late arrivals into the daily report.",
            "why": "The chart can close promptly while the durable event stream supports corrected reporting."
          },
          {
            "level": "No Hire",
            "answer": "Bucket both outputs by arrival time and finalize each bucket on the first pass.",
            "why": "Yesterday’s plays land in today’s report, breaking the required event-time counts."
          },
          {
            "level": "Senior",
            "answer": "Compute the chart and report from retained events in separate periodic event-time batch jobs.",
            "why": "This can yield accurate results. Frequent chart batches are costly, and their cadence must still meet the provisional deadline."
          }
        ]
      }
    ]
  }
];
