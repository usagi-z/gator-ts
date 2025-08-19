# gator - a cli RSS feed aggregator

## dependencies
- flox
  https://flox.dev/docs/install-flox/install/
  needed to install and manage dependencies like:
  - postgres
  - nodejs
  - typescript & typescript-language-server
## config file
located at ~/.gatorconfig.json, it contains two keys:
- db_url
  a `postgres://...` url pointing to running db instance
- current_user_name
  user currently logged in, no need to modify it manually;
  it can be set with an `npm start login username` command
## commands
each run with `npm start $command`
- `register $username`
  add a user $username and also set it as current
- `login $username`
  set $username as current user
- `users`
  list users
- `addfeed $name $url`
  add an RSS feed with $name and $url
- `feeds`
  list feeds
- `follow $url`
  follow a feed with $url
- `unfollow $url`
  unfollow a feed with $url
- `following`
  list feeds followed by current user
- `agg $timeBetweenReqs`
  fetch new feeds every $timeBetweenReqs
- `browse $number`
  browse new posts, at most $number, 2 if not specified
 
