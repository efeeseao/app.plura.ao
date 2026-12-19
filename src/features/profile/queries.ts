import "server-only";

import { io } from "next/cache";

import { usernameCandidates } from "@/features/profile/username";
import {
  type BadgeKey,
  heldBadges,
  isProfileVerified,
  profileVerification,
  shownBadge,
} from "@/lib/badges";
import { db } from "@/lib/db";

/**
 * The profile of a user, created on first need with a username made from
 * their name. Onboarding calls it at the end; anywhere else it only reads.
 */
export async function ensureProfile(user: { id: string; name: string }) {
  const existing = await db().profile.findUnique({ where: { userId: user.id } });
  if (existing) {
    return existing;
  }
  for (const username of usernameCandidates(user.name)) {
    try {
      return await db().profile.create({ data: { userId: user.id, username } });
    } catch (error) {
      // P2002: unique constraint. Either the username is taken (try the next)
      // or another request created this profile a moment ago (read it).
      if (!(
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      )) {
        throw error;
      }
      const created = await db().profile.findUnique({ where: { userId: user.id } });
      if (created) {
        return created;
      }
    }
  }
  throw new Error("Could not find a free username");
}

export async function publicVerificationOf(userId: string): Promise<boolean> {
  const verification = await db().userBadge.findUnique({
    where: { userId_badgeKey: { userId, badgeKey: profileVerification.key } },
    select: { id: true },
  });
  return verification !== null;
}

/** Whether the account can sign in with a password, or only through Google or GitHub. */
export async function hasPassword(userId: string): Promise<boolean> {
  const account = await db().account.findFirst({
    where: { userId, providerId: "credential" },
    select: { id: true },
  });
  return account !== null;
}

/**
 * The sessions a person has open, newest activity first. Only what the
 * settings page shows is read: the tokens never leave the database.
 */
export async function listOpenSessions(userId: string) {
  return db().session.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    select: { id: true, userAgent: true, ipAddress: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
}

export interface PublicProfile {
  userId: string;
  username: string;
  name: string;
  image: string | null;
  headline: string | null;
  bio: string | null;
  websiteUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  /** Profiles picked in onboarding, such as "student". */
  profiles: string[];
  /** Null when the person chose not to show it, or never said. */
  location: { residence: string; province: string | null; country: string | null } | null;
  memberNumber: number | null;
  memberSince: Date;
  badges: BadgeKey[];
  verified: boolean;
  /** The one shown beside the name, or null. */
  shownBadge: BadgeKey | null;
  /** Set when the team hid this account: only its owner and the team may see the page. */
  hidden: { reason: string | null } | null;
}

/**
 * What anyone may see of a person. Nothing private leaves here: no email, no
 * objectives, no answer to "how did you find us".
 */
export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  // The database client draws random values when it is first built: per request, never in the static shell.
  await io();
  const profile = await db().profile.findUnique({
    where: { username: username.toLowerCase() },
    include: {
      user: {
        select: {
          name: true,
          image: true,
          createdAt: true,
          hiddenAt: true,
          hiddenReason: true,
          onboarding: {
            select: {
              memberNumber: true,
              profiles: true,
              residence: true,
              province: true,
              country: true,
            },
          },
          badges: { select: { badgeKey: true } },
        },
      },
    },
  });
  if (!profile) {
    return null;
  }

  const { user } = profile;
  const onboarding = user.onboarding;
  const badges = heldBadges(user.badges.map((badge) => badge.badgeKey));

  return {
    userId: profile.userId,
    hidden: user.hiddenAt ? { reason: user.hiddenReason } : null,
    username: profile.username,
    name: user.name,
    image: user.image,
    headline: profile.headline,
    bio: profile.bio,
    websiteUrl: profile.websiteUrl,
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
    profiles: onboarding?.profiles ?? [],
    location:
      profile.showLocation && onboarding
        ? {
            residence: onboarding.residence,
            province: onboarding.province,
            country: onboarding.country,
          }
        : null,
    memberNumber: onboarding?.memberNumber ?? null,
    memberSince: user.createdAt,
    badges,
    verified: isProfileVerified(user.badges),
    shownBadge: shownBadge(badges, profile.shownBadge),
  };
}
