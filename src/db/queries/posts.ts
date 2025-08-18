import { db } from "..";
import { feedFollows, posts } from "../schema";
import { eq } from "drizzle-orm";


export async function createPost(title: string, url: string, description: string, publishedAt: Date, feedId: string) {
    const [result] = await db
        .insert(posts)
        .values({
            title,
            url,
            description,
            publishedAt,
            feedId,
        })
        .returning()
        .onConflictDoNothing();
    return result;
}

export async function getPostsForUser(userId: string, limit: number) {
    const results = await db
        .select()
        .from(posts)
        .innerJoin(feedFollows, eq(feedFollows.feed_id, posts.feedId))
        .where(eq(feedFollows.user_id, userId))
        // TODO should it be desc?
        .orderBy(posts.publishedAt)
        .limit(limit);

    return results;
}
