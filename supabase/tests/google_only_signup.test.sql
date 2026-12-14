begin;
select plan(8);

select is(public.hook_before_user_created('{"user":{"app_metadata":{"provider":"google"},"is_anonymous":false}}'), '{}'::jsonb, 'a Google sign-up is allowed');
select is(public.hook_before_user_created('{"user":{"app_metadata":{"provider":"email"},"is_anonymous":false}}') #>> '{error,message}',
  'New accounts use Continue with Google.', 'a password sign-up is rejected with a user-facing message');
select is(public.hook_before_user_created('{"user":{"app_metadata":{"provider":"email"}}}') #>> '{error,http_code}', '400', 'and answers 400');
select isnt(public.hook_before_user_created('{"user":{"app_metadata":{"provider":"phone"}}}') #>> '{error,message}', null, 'a phone sign-up is rejected');
select isnt(public.hook_before_user_created('{"user":{"app_metadata":{"provider":"google"},"is_anonymous":true}}') #>> '{error,message}', null, 'an anonymous sign-in is rejected');
select isnt(public.hook_before_user_created('{"user":{"app_metadata":{}}}') #>> '{error,message}', null, 'an event without a provider is rejected');

select ok(has_function_privilege('supabase_auth_admin', 'public.hook_before_user_created(jsonb)', 'execute'), 'Auth can run the hook');
select ok(not has_function_privilege('anon', 'public.hook_before_user_created(jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.hook_before_user_created(jsonb)', 'execute'), 'the Data API roles cannot');

select * from finish();
rollback;
