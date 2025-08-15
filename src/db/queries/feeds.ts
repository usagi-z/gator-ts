import { db } from "..";
import { users, feeds, feedFollows } from "../schema";
import { eq, and, sql } from "drizzle-orm";


export async function createFeed(name: string, url: string, user_id: string) {
    const [result] = await db
        .insert(feeds)
        .values({
            name,
            url,
            user_id,
        })
        .returning();
    return result;
}

export async function createFeedFollow(userId: string, feedId: string) {
    const [feedFollow] = await db
        .insert(feedFollows)
        .values({
            user_id: userId,
            feed_id: feedId,
        })
        .returning();
    const [result] = await db
        .select({
            id: feedFollows.id,
            createdAt: feedFollows.createdAt,
            updatedAt: feedFollows.updatedAt,
            feedName: feeds.name,
            userName: users.name,
        })
        .from(feedFollows)
        .innerJoin(feeds, eq(feedFollows.feed_id, feeds.id))
        .innerJoin(users, eq(feedFollows.user_id, users.id))
        .where(eq(feedFollows.id, feedFollow.id))
    return result;
}

export async function removeFeedFollow(userId: string, feedId: string) {
    const deletedFeedFollow = await db
    .delete(feedFollows)
        .where(and(eq(feedFollows.user_id, userId),
                   eq(feedFollows.feed_id, feedId)));

}

export async function getFeedFollowsForUser(userId: string) {
    const results = await db
        .select({
            userName: users.name,
            feedName: feeds.name,
            feedUrl: feeds.url,
        })
        .from(feedFollows)
        .innerJoin(feeds, eq(feeds.id, feedFollows.feed_id))
        .innerJoin(users, eq(users.id, feedFollows.user_id))
        .where(eq(feedFollows.user_id, userId));
    return results;
}

export async function getFeeds() {
    const results = await db.select().from(feeds);
    return results;
}


export async function getFeedByUrl(url: string) {
    const [result] = await db.select().from(feeds).where(eq(feeds.url, url));
    return result;
}

export async function markFeedFetched(feedId: string) {
    const [result] = await db
        .update(feeds)
        .set({ updatedAt: sql`NOW()`, lastFetchedAt: sql`NOW()` })
        .where(eq(feeds.id, feedId))
        .returning();
    return result;
}

export async function getNextFeedToFetch() {
    const [result] =  await db
        .select()
        .from(feeds)
        .orderBy(sql`${feeds.lastFetchedAt} desc nulls first`)
        .limit(1);
    return result;
}
