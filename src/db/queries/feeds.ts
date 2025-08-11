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

// export async function getUserByName(name: string) {
//     const [result] = await db.select().from(users).where(eq(users.name, name))
//     return result;
// }

// export async function getUsers() {
//     const results = await db.select().from(users);
//     return results;
// }

// export async function deleteAllUsers() {
//     const results = await db.delete(users).returning();
//     return results;
// }
