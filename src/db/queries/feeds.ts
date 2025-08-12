import { db } from "..";
import { users, feeds } from "../schema";
// import { eq } from "drizzle-orm";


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

// export async function createFeedFollow() {
//     const results = await db.select().from(feeds);
//     return results;
// }

export async function getFeeds() {
    const results = await db.select().from(feeds);
    return results;
}
