'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArenaCard } from '@/components/arena/ArenaCard';
import { StickyCalcBar } from '@/components/arena/StickyCalcBar';
import { RebutPanel } from '@/components/arena/RebutPanel';
import { getOrCreateSessionId } from '@/lib/sessionId';
import type { TVProduct } from '@/types/product';
import type { VoteAggregateRow, RebutReason } from '@/lib/arena/types';

interface ArenaClientProps {
  size: number;
  altSize: number;
  distanceMeters: number;
  products: TVProduct[];
  region: 'zh-CN' | 'en-US';
}

const VOTE_KEY_PREFIX = 'arena_vote';

export function ArenaClient({ size, altSize, distanceMeters, products, region }: ArenaClientProps) {
  const [aggregate, setAggregate] = useState<VoteAggregateRow[]>([]);
  const [userPickId, setUserPickId] = useState<number | null>(null);
  const [reasons, setReasons] = useState<{ for: RebutReason[]; against: RebutReason[] } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const lastVoteAtRef = useRef<number>(0);

  const voteKey = `${VOTE_KEY_PREFIX}:${size}`;

  // restore local pick + fetch aggregate
  useEffect(() => {
    const stored = localStorage.getItem(voteKey);
    if (stored) setUserPickId(Number(stored));

    fetch(`/api/arena/aggregate?size=${size}&region=${region}&distance=${distanceMeters}`)
      .then((r) => r.json())
      .then((data) => setAggregate(data.aggregate ?? []))
      .catch(() => setAggregate([]));
  }, [size, region, distanceMeters, voteKey]);

  // fetch rebuttal when user picks
  useEffect(() => {
    if (userPickId === null) return;
    const crowdTopId = aggregate[0]?.tvProductId;
    if (!crowdTopId || crowdTopId === userPickId) {
      setReasons({ for: [], against: [] });
      return;
    }
    Promise.all([
      fetch(`/api/arena/rebut?tvProductId=${crowdTopId}&region=${region}&distance=${distanceMeters}`).then((r) => r.json()),
      fetch(`/api/arena/rebut?tvProductId=${userPickId}&region=${region}&distance=${distanceMeters}`).then((r) => r.json()),
    ])
      .then(([crowdR, userR]) => {
        setReasons({
          for: crowdR.reasons_for ?? [],
          against: userR.reasons_for ?? [],
        });
      })
      .catch(() => setReasons({ for: [], against: [] }));
  }, [userPickId, aggregate, region, distanceMeters]);

  const handleVote = useCallback(
    async (tvProductId: number) => {
      const now = Date.now();
      if (submitting || now - lastVoteAtRef.current < 5000) return;
      setSubmitting(true);
      lastVoteAtRef.current = now;

      // optimistic local update
      const prevPickId = userPickId;
      setUserPickId(tvProductId);
      localStorage.setItem(voteKey, String(tvProductId));

      try {
        const sessionId = getOrCreateSessionId();
        await fetch('/api/arena/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            sizeInches: size,
            region,
            distanceMeters,
            tvProductId,
          }),
        });
        // refresh aggregate
        const fresh = await fetch(
          `/api/arena/aggregate?size=${size}&region=${region}&distance=${distanceMeters}`
        ).then((r) => r.json());
        setAggregate(fresh.aggregate ?? []);
      } catch {
        // rollback on error
        setUserPickId(prevPickId);
        if (prevPickId !== null) {
          localStorage.setItem(voteKey, String(prevPickId));
        } else {
          localStorage.removeItem(voteKey);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, userPickId, voteKey, size, region, distanceMeters]
  );

  const pctById = useMemo(() => {
    const m = new Map<number, number>();
    aggregate.forEach((a) => m.set(a.tvProductId, a.pct));
    return m;
  }, [aggregate]);

  const crowdTopId = aggregate[0]?.tvProductId ?? null;
  const userPick = useMemo(
    () => products.find((p) => p.id === userPickId) ?? null,
    [products, userPickId]
  );
  const crowdTop = useMemo(
    () => products.find((p) => p.id === crowdTopId) ?? null,
    [products, crowdTopId]
  );

  return (
    <>
      <StickyCalcBar currentSize={size} altSize={altSize} distanceMeters={distanceMeters} />

      <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
        本月 {size}" 主流 {products.length} 款
      </h1>
      <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
        选你想买的那台 — 投完看群众更选谁
      </p>

      <motion.div
        className="grid gap-3"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}
      >
        {products.map((p) => (
          <ArenaCard
            key={p.id}
            product={p}
            pct={pctById.get(p.id) ?? null}
            isUserPick={p.id === userPickId}
            isCrowdTop={p.id === crowdTopId && p.id !== userPickId}
            onVote={() => handleVote(p.id)}
            disabled={submitting}
          />
        ))}
      </motion.div>

      {userPick && crowdTop && reasons && (
        <RebutPanel
          userPick={userPick}
          userPickPct={pctById.get(userPick.id) ?? 0}
          crowdTop={crowdTop}
          crowdTopPct={pctById.get(crowdTop.id) ?? 0}
          reasonsFor={reasons.for}
          reasonsAgainst={reasons.against}
          onStay={() => {/* no-op: vote already cast */}}
          onSwitch={() => handleVote(crowdTop.id)}
          onBackToGrid={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        />
      )}
    </>
  );
}
