import { readConfig, setUser } from "./config";
import { createFeed, createFeedFollow, getFeedByUrl, getFeedFollowsForUser, getFeeds, getNextFeedToFetch, markFeedFetched, removeFeedFollow } from "./db/queries/feeds";
import { createUser, deleteAllUsers, getUserById, getUserByName, getUsers } from "./db/queries/users";
import { XMLParser } from "fast-xml-parser";
import { Feed, User } from "./db/schema";
import { parseDuration } from "./util";
import { createPost, getPostsForUser } from "./db/queries/posts";

type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  const headers = { "User-Agent": "gator" }
  const response = await fetch(feedURL, {
    method: "GET",
    headers,
  });

  const responseText = await response.text();
  const parser = new XMLParser();
  const parsed = parser.parse(responseText).rss;
  if (parsed.channel === undefined) {
    throw Error(`could not read channel`)
  }

  const { title, link, description } = parsed.channel;
  if (title === undefined ||
    link === undefined ||
    description === undefined) {
    throw Error(`could not read channel metadata`)
  }

  if (parsed.channel.item === undefined) {
    throw Error('channel has no items')
  }
  let resultItem: RSSItem[] = [];
  if (!Array.isArray(parsed.channel.item)) {
    resultItem = [];
  } else {
    parsed.channel.item.forEach((i: any) => {
      let { title, link, description, pubDate } = i;
      if (title !== undefined &&
        link !== undefined &&
        description !== undefined &&
        pubDate !== undefined
      ) {
        resultItem.push({ title, link, description, pubDate });
      }
    });
  }
  return {
    channel: {
      title,
      link,
      description,
      item: resultItem
    }
  }
}


type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;


function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async function(cmdName: string, ...args: string[]): Promise<void> {
    const currentUserName = readConfig().currentUserName;
    const currentUser = await getUserByName(currentUserName);
    if (currentUser === undefined) {
      throw Error(`user '${currentUser}' doesn't exist`);
    }
    await handler(cmdName, currentUser, ...args);
  };
}

type CommandRegistry = Record<string, CommandHandler>;

function registerCommand(registry: CommandRegistry, cmdName: string, handler: CommandHandler) {
  if (registry[cmdName] === undefined) {
    registry[cmdName] = handler;
  }
}

async function runCommand(registry: CommandRegistry, cmdName: string, ...args: string[]) {
  if (registry[cmdName] !== undefined) {
    await registry[cmdName](cmdName, ...args);
  }
}

async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
  const username = args[0];
  if (username === undefined) {
    throw Error('username is required');
  }
  const user = await getUserByName(username);
  if (user === undefined) {
    throw Error(`user '${username}' doesn't exist`);
  }
  const cfg = readConfig();
  setUser(cfg, username);
  console.log("User has been set to", username);
}

async function handlerRegister(cmdName: string, ...args: string[]): Promise<void> {
  const username = args[0];
  if (username === undefined) {
    throw Error('username is required');
  }
  const existingUser = await getUserByName(username);
  if (existingUser !== undefined) {
    throw Error(`user '${username}' already exists`);
  }
  const createdUser = await createUser(username);
  const cfg = readConfig();
  setUser(cfg, username);
  console.log(`user ${username} was created`);
  console.log(createdUser);
}

async function handlerReset(cmdName: string, ...args: string[]): Promise<void> {
  const results = await deleteAllUsers();
  if (results === undefined) {
    throw Error('database reset not successful')
  }
  console.log(`deleted ${results.length} records from the users table`);
};

async function handlerUsers(cmdName: string, ...args: string[]): Promise<void> {
  const results = await getUsers();
  if (results === undefined) {
    throw Error('reading users not successful')
  }
  const currentUser = readConfig().currentUserName;
  results.forEach((user) => {
    console.log('*', user.name, user.name === currentUser ? '(current)' : '');
  });
};

async function scrapeFeeds() {
  const next = await getNextFeedToFetch();
  await markFeedFetched(next.id);
  console.log('fetching feed:', next.name);
  const feed = await fetchFeed(next.url);
  for (const item of feed.channel.item) {
    console.log('*', item.title);
    console.log(' ', item.pubDate);
    const result = await createPost(
      item.title,
      item.link,
      item.description,
      new Date(item.pubDate),
      next.id
    );
    if (result === undefined) {
      throw Error('failed to save the post to database');
    }
  }
  console.log("\n");
}

async function handlerAgg(cmdName: string, ...args: string[]): Promise<void> {
  const timeBetweenReqsArg = args[0];
  if (timeBetweenReqsArg === undefined) {
    throw Error('need a time_between_reqs argument');
  }
  const timeBetweenReqs = parseDuration(timeBetweenReqsArg);
  console.log('collecting feeds every', timeBetweenReqs, 'ms');

  const handleError = (error: any) => {
    console.error(error);
  };
  scrapeFeeds().catch(handleError);
  const interval = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, timeBetweenReqs);

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("shutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
};

function printFeed(feed: Feed, user: User) {
  console.log('adding feed:', feed.name, 'as user', user.name);
}

async function handlerAddFeed(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const name = args[0];
  if (name === undefined) {
    throw Error('please provide name of a feed');
  }

  const url = args[1];
  if (url === undefined) {
    throw Error('please provide url of a feed');
  }

  const feed = await createFeed(name, url, user.id);
  if (feed === undefined) {
    throw Error('failure creating a feed');
  }

  await createFeedFollow(user.id, feed.id);
  printFeed(feed, user);
};

async function handlerListFeeds(cmdName: string, ...args: string[]): Promise<void> {
  const results = await getFeeds();
  if (results === undefined) {
    throw Error('reading feeds not successful')
  }
  for (const feed of results) {
    console.log('*', feed.name);
    console.log(' ', feed.url)
    const user = await getUserById(feed.user_id);
    let userName;
    if (user === undefined) {
      userName = '*orphaned*';
    } else {
      userName = user.name;
    }
    console.log(' ', userName);
  }
};

async function handlerFollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const url = args[0];
  if (url === undefined) {
    throw Error('please provide a url of a feed');
  }

  const feed = await getFeedByUrl(url);
  if (url === undefined) {
    throw Error('feed not found');
  }

  const follow = await createFeedFollow(user.id, feed.id);
  console.log('following feed:', follow.feedName);
  console.log('as user:', follow.userName);

};

async function handlerFollowing(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const feedsFollowed = await getFeedFollowsForUser(user.id);
  console.log('user', user.name, 'is following:')
  for (const ff of feedsFollowed) {
    console.log('-', ff.feedName);
  }
};

async function handlerUnfollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const url = args[0];
  if (url === undefined) {
    throw Error('please provide a url of a feed');
  }

  const feed = await getFeedByUrl(url);
  if (url === undefined) {
    throw Error('feed not found');
  }

  const follow = await removeFeedFollow(user.id, feed.id);
  if (follow === undefined) {
    // TODO add details
    throw Error('could not remove a feed follow')
  }
  console.log('unfollowing feed:', feed.name);
  console.log('as user:', user.name);

};

async function handlerBrowse(cmdName: string, user: User, ...args: string[]): Promise<void> {
  const limitArg = args[0];
  let limit;
  if (limitArg === undefined) {
    limit = 2;
  } else {
    limit = Number(limitArg);
  }
  const posts = await getPostsForUser(user.id, limit);  
  for (const post of posts) {
    console.log('*', post.posts.title);
    console.log(' ', post.posts.url);
    console.log(' ', post.posts.publishedAt);
  }
  
};

async function main() {
  const registry: CommandRegistry = {};
  registerCommand(registry, "login", handlerLogin);
  registerCommand(registry, "register", handlerRegister);
  registerCommand(registry, "reset", handlerReset);
  registerCommand(registry, "users", handlerUsers);
  registerCommand(registry, "agg", handlerAgg);
  registerCommand(registry, "addfeed", middlewareLoggedIn(handlerAddFeed));
  registerCommand(registry, "feeds", handlerListFeeds);
  registerCommand(registry, "follow", middlewareLoggedIn(handlerFollow));
  registerCommand(registry, "following", middlewareLoggedIn(handlerFollowing));
  registerCommand(registry, "unfollow", middlewareLoggedIn(handlerUnfollow));
  registerCommand(registry, "browse", middlewareLoggedIn(handlerBrowse));

  const args = process.argv.splice(2);

  const cmdName = args.shift()
  if (cmdName === undefined) {
    console.log('no command provided');
    process.exit(1);
  }

  try {
    await runCommand(registry, cmdName, ...args);
  } catch (e: any) {
    console.log(e.message);
    process.exit(1);
  }
  process.exit(0);
}


main();
