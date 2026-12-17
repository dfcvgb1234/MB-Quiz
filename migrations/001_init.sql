create table if not exists games (
  id text primary key,
  code text not null unique,
  host_token text not null,
  status text not null default 'lobby',
  target_score int not null default 10,
  difficulty text not null default 'any',
  round_seconds int not null default 20,
  vote_seconds int not null default 15,
  opentdb_token text,
  round_no int not null default 0,
  phase_started_at timestamptz,
  phase_ends_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

create table if not exists players (
  id text primary key,
  game_id text not null references games(id) on delete cascade,
  name text not null,
  token text not null unique,
  score int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists players_game_idx on players(game_id);

create table if not exists rounds (
  id text primary key,
  game_id text not null references games(id) on delete cascade,
  round_no int not null,
  category_options jsonb not null,
  category_id int,
  category_name text,
  question text,
  question_type text,
  difficulty text,
  answers jsonb,
  correct_index int,
  created_at timestamptz not null default now(),
  unique (game_id, round_no)
);

create table if not exists votes (
  round_id text not null references rounds(id) on delete cascade,
  player_id text not null references players(id) on delete cascade,
  category_id int not null,
  created_at timestamptz not null default now(),
  primary key (round_id, player_id)
);

create table if not exists answers (
  round_id text not null references rounds(id) on delete cascade,
  player_id text not null references players(id) on delete cascade,
  answer_index int not null,
  correct boolean not null,
  answered_at timestamptz not null default now(),
  primary key (round_id, player_id)
);
