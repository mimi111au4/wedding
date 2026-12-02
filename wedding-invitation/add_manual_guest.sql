-- 後台「新增賓客（不經喜帖）」使用的函式
-- 在 Supabase 的 SQL Editor 貼上並執行一次即可。
--
-- 做的事：
--   1. 確認登入者是這場婚禮的擁有者
--   2. 在 rsvp_responses 新增一筆「出席」的回覆（備註前面會加「代為新增」，方便在後台辨認）
--   3. 呼叫你原本就有的 sync_rsvp_guests，把這筆回覆同步成賓客名單
--
-- 如果執行時出現「null value in column ...」之類的錯誤，代表 rsvp_responses
-- 還有其他必填欄位，請把錯誤訊息貼給我，我再補上。

create or replace function public.admin_add_manual_rsvp(
  p_wedding_id uuid,
  p_name text,
  p_count integer,
  p_vegetarian_count integer,
  p_guest_side text,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin

  if auth.uid() is null then
    raise exception '請先登入';
  end if;

  if not exists (
    select 1 from public.weddings w
    where w.id = p_wedding_id and w.owner_id = auth.uid()
  ) then
    raise exception '沒有這場婚禮的管理權限';
  end if;

  if coalesce(trim(p_name), '') = '' then
    raise exception '請填姓名';
  end if;

  if p_count is null or p_count < 1 or p_count > 20 then
    raise exception '出席人數不正確';
  end if;

  if p_vegetarian_count is null or p_vegetarian_count < 0 or p_vegetarian_count > p_count then
    raise exception '素食人數不正確';
  end if;

  if p_guest_side not in ('男方親友', '女方親友', '雙方共同朋友') then
    raise exception '請選擇哪一方的親友';
  end if;

  insert into public.rsvp_responses (
    wedding_id, name, status, count, meat_count, vegetarian_count, guest_side, note
  ) values (
    p_wedding_id,
    trim(p_name),
    '出席',
    p_count,
    p_count - p_vegetarian_count,
    p_vegetarian_count,
    p_guest_side,
    '代為新增' || case when coalesce(trim(p_note), '') = '' then '' else '：' || trim(p_note) end
  )
  returning id into v_id;

  perform public.sync_rsvp_guests(p_wedding_id);

  return v_id;

end;
$$;

revoke all on function public.admin_add_manual_rsvp(uuid, text, integer, integer, text, text) from public;
grant execute on function public.admin_add_manual_rsvp(uuid, text, integer, integer, text, text) to authenticated;
