/* =========================================
   RSVP 獨立功能
   01. 初始化
========================================= */

document.addEventListener("DOMContentLoaded", function () {

  // =========================================
  // 01. Supabase 連線
  // =========================================

  let supabaseClient = null;

  const WEDDING_ID = "4cdc2bff-4152-4e75-9e73-cfaa15205c02";

  if (
    window.supabase &&
    window.SUPABASE_URL &&
    window.SUPABASE_ANON_KEY
  ) {
    supabaseClient = window.supabase.createClient(
      window.SUPABASE_URL,
      window.SUPABASE_ANON_KEY
    );

    console.log("[RSVP] Supabase 連線設定完成");

  } else {
    console.error("[RSVP] Supabase 連線設定失敗");
  }


  // =========================================
  // 02. 表單與畫面元素
  // =========================================

  const attendForm = document.getElementById("attendForm");
  const declineForm = document.getElementById("declineForm");

  const attendWrapper = document.getElementById("attendFormWrapper");
  const declineWrapper = document.getElementById("declineFormWrapper");

  const rsvpMessage = document.getElementById("rsvpMessage");

  const attendCount = document.getElementById("attendCount");
  const customCount = document.getElementById("customCount");
  const guestSide = document.getElementById("guestSide");

  const meatMinus = document.getElementById("meatMinus");
  const meatPlus = document.getElementById("meatPlus");
  const vegetarianMinus = document.getElementById("vegetarianMinus");
  const vegetarianPlus = document.getElementById("vegetarianPlus");

  const meatDisplay = document.getElementById("meatCount");
  const vegetarianDisplay = document.getElementById("vegetarianCount");
  const dietTotal = document.getElementById("dietTotal");
  const requiredDietTotal = document.getElementById("requiredDietTotal");
  const dietMessage = document.getElementById("dietMessage");


  const childChairMinus = document.getElementById("childChairMinus");
  const childChairPlus = document.getElementById("childChairPlus");
  const childChairDisplay = document.getElementById("childChairCount");
  const childChairInput = document.getElementById("childChairValue");
  const specialNeedsNote = document.getElementById("specialNeedsNote");

  const paperInvitation = document.getElementById("paperInvitation");
  const paperDelivery = document.getElementById("paperDelivery");
  const paperAddress = document.getElementById("paperAddress");
  const paperDeliveryBox = document.getElementById("paperDeliveryBox");
  const paperAddressBox = document.getElementById("paperAddressBox");
  const paperHandHint = document.getElementById("paperHandHint");


  // 專屬編輯 Token
  const urlParams = new URLSearchParams(window.location.search);
  let editToken = urlParams.get("edit") || null;


  // =========================================
  // 03. 共用小工具
  // =========================================

  function clean(value, maxLength = 500) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLength);
  }


  function setFormStatus(form, message) {

    if (!form) return;

    let status = form.querySelector(".form-status");

    if (!status) {
      status = document.createElement("p");
      status.className = "form-status";
      status.setAttribute("aria-live", "polite");
      form.appendChild(status);
    }

    status.textContent = message;
  }


  function closeModal(wrapper) {

    if (wrapper) {
      wrapper.classList.remove("active");
      wrapper.style.display = "none";
    }
  }


  function showSuccess(message, token = null) {

    closeModal(attendWrapper);
    closeModal(declineWrapper);

    if (!rsvpMessage) return;

    rsvpMessage.replaceChildren();
    rsvpMessage.style.display = "block";
    rsvpMessage.style.visibility = "visible";

    const messageText = document.createElement("p");
    messageText.textContent = message;
    rsvpMessage.appendChild(messageText);

    // 不再顯示專屬修改連結；如需修改，請賓客聯絡新人，由後台修改
    const hint = document.createElement("p");
    hint.textContent = "如需修改回覆，請直接聯絡新人。";
    hint.style.marginTop = "10px";
    hint.style.fontSize = "0.9em";
    hint.style.opacity = "0.75";
    rsvpMessage.appendChild(hint);
  }


  // =========================================
  // 05. 表單欄位填入工具
  // =========================================

  function setField(form, name, value) {

    if (!form) return;

    const field = form.elements.namedItem(name);

    if (field) {
      field.value = value ?? "";
    }
  }


  // =========================================
  // 06. 餐點人數分配
  // =========================================

  let meatValue = 0;
  let vegetarianValue = 0;


  function getRequiredCount() {

    if (!attendCount) return 0;

    if (attendCount.value === "custom") {

      const number = Number(customCount.value);

      return Number.isInteger(number) && number >= 4
        ? number
        : 0;
    }

    return Number(attendCount.value) || 0;
  }


  function updateDietCounters() {

    if (
      !meatDisplay ||
      !vegetarianDisplay ||
      !dietTotal ||
      !requiredDietTotal ||
      !dietMessage
    ) {
      return;
    }

    const required = getRequiredCount();
    const total = meatValue + vegetarianValue;

    meatDisplay.textContent = meatValue;
    vegetarianDisplay.textContent = vegetarianValue;

    dietTotal.textContent = total;
    requiredDietTotal.textContent = required;

    if (required === 0) {

      dietMessage.textContent = "請先選擇正確的出席人數。";
      dietMessage.style.color = "#a87955";

    } else {

      dietMessage.textContent = "餐點人數分配完成！";
      dietMessage.style.color = "#66836b";
    }

    if (meatPlus) meatPlus.disabled = vegetarianValue <= 0;
    if (meatMinus) meatMinus.disabled = meatValue <= 0;

    if (vegetarianPlus) vegetarianPlus.disabled = meatValue <= 0;
    if (vegetarianMinus) vegetarianMinus.disabled = vegetarianValue <= 0;
  }


  function resetDietAllocation() {

    const required = getRequiredCount();

    vegetarianValue = Math.min(vegetarianValue, required);
    meatValue = required - vegetarianValue;

    updateDietCounters();
  }


  function setDietAllocation(meat, vegetarian) {

    meatValue = Number(meat) || 0;
    vegetarianValue = Number(vegetarian) || 0;

    updateDietCounters();
  }


  if (
    attendCount &&
    customCount &&
    meatMinus &&
    meatPlus &&
    vegetarianMinus &&
    vegetarianPlus
  ) {

    meatPlus.addEventListener("click", function () {

      if (vegetarianValue > 0) {
        meatValue++;
        vegetarianValue--;
        updateDietCounters();
      }
    });


    meatMinus.addEventListener("click", function () {

      if (meatValue > 0) {
        meatValue--;
        vegetarianValue++;
        updateDietCounters();
      }
    });


    vegetarianPlus.addEventListener("click", function () {

      if (meatValue > 0) {
        meatValue--;
        vegetarianValue++;
        updateDietCounters();
      }
    });


    vegetarianMinus.addEventListener("click", function () {

      if (vegetarianValue > 0) {
        vegetarianValue--;
        meatValue++;
        updateDietCounters();
      }
    });


    attendCount.addEventListener("change", function () {

      if (attendCount.value === "custom") {

        customCount.style.display = "block";
        customCount.required = true;

      } else {

        customCount.style.display = "none";
        customCount.required = false;
        customCount.value = "";
      }

      resetDietAllocation();
    });


    customCount.addEventListener("input", resetDietAllocation);

    resetDietAllocation();

  } else {

    console.error("[RSVP] 餐點分配 HTML 元素不完整");
  }


  
  // =========================================
  // 06-1. 兒童椅張數
  // =========================================

  let childChairValue = 0;
  const CHILD_CHAIR_MAX = 5;

  // 兒童椅上限：不可超過出席人數，最多 5 張
  function getChildChairLimit() {
    return Math.min(CHILD_CHAIR_MAX, getRequiredCount());
  }

  function updateChildChair() {

    const limit = getChildChairLimit();

    // 人數減少時，自動調整兒童椅數量
    childChairValue = Math.min(childChairValue, limit);

    if (childChairDisplay) {
      childChairDisplay.textContent = childChairValue;
    }

    if (childChairInput) {
      childChairInput.value = childChairValue;
    }

    if (childChairMinus) {
      childChairMinus.disabled = childChairValue <= 0;
    }

    if (childChairPlus) {
      childChairPlus.disabled = childChairValue >= limit;
    }
  }

  if (childChairMinus && childChairPlus) {

    childChairPlus.addEventListener("click", function () {

      if (childChairValue < getChildChairLimit()) {
        childChairValue++;
        updateChildChair();
      }

    });

    childChairMinus.addEventListener("click", function () {

      if (childChairValue > 0) {
        childChairValue--;
        updateChildChair();
      }

    });

    // 出席人數改變時，同步檢查兒童椅上限
    if (attendCount) {
      attendCount.addEventListener("change", updateChildChair);
    }

    if (customCount) {
      customCount.addEventListener("input", updateChildChair);
    }

    updateChildChair();
  }

  // =========================================
  // 06-2. 紙本喜帖（需要 → 郵寄／親送 → 郵寄才填地址）
  // =========================================

  function updatePaperFields() {

    if (!paperInvitation) return;

    const needPaper = paperInvitation.value === "需要";
    const method = paperDelivery ? paperDelivery.value : "";

    if (paperDeliveryBox) paperDeliveryBox.hidden = !needPaper;
    if (paperDelivery) paperDelivery.required = needPaper;

    const needAddress = needPaper && method === "郵寄";

    if (paperAddressBox) paperAddressBox.hidden = !needAddress;
    if (paperAddress) paperAddress.required = needAddress;

    if (paperHandHint) paperHandHint.hidden = !(needPaper && method === "親送");

    // 不需要時清空，避免送出舊資料
    if (!needPaper && paperDelivery) paperDelivery.value = "";
    if (!needAddress && paperAddress) paperAddress.value = "";
  }

  if (paperInvitation) {
    paperInvitation.addEventListener("change", updatePaperFields);
  }

  if (paperDelivery) {
    paperDelivery.addEventListener("change", updatePaperFields);
  }

  updatePaperFields();


  // =========================================
  // 07. 表單重設
  // =========================================

  function resetAttendForm() {

    if (!attendForm) return;

    attendForm.reset();

    if (customCount) {
      customCount.style.display = "none";
      customCount.required = false;
    }

    meatValue = 0;
    vegetarianValue = 0;

    resetDietAllocation();

    childChairValue = 0;
    updateChildChair();
    updatePaperFields();

    setFormStatus(attendForm, "");
  }


  // =========================================
  // 08. 載入既有 RSVP
  // =========================================

  async function loadExistingRsvp() {

    if (!editToken || !supabaseClient) return;

    try {

      if (rsvpMessage) {
        rsvpMessage.textContent = "正在載入你的回覆資料…";
        rsvpMessage.style.display = "block";
      }

      const { data, error } = await supabaseClient.functions.invoke(
        "rsvp-edit",
        {
          body: {
            action: "load",
            token: editToken
          }
        }
      );

      if (error) throw error;

      if (!data || !data.success || !data.rsvp) {
        throw new Error(data?.message || "無法讀取原本的回覆");
      }

      const rsvp = data.rsvp;

      // 姓名與備註先填入兩份表單
      setField(attendForm, "name", rsvp.name);
      setField(attendForm, "note", rsvp.note);

      setField(declineForm, "name", rsvp.name);
      setField(declineForm, "note", rsvp.note);
      // 載入原本選擇的親友分類
if (guestSide && rsvp.guest_side) {
  guestSide.value = rsvp.guest_side;
}

      // 如果原本是出席，載入人數及葷素
      if (rsvp.status === "出席") {

        const count = Number(rsvp.count);

        if (count <= 3 && count >= 1) {

          attendCount.value = String(count);

          customCount.style.display = "none";
          customCount.required = false;

        } else {

          attendCount.value = "custom";

          customCount.style.display = "block";
          customCount.required = true;
          customCount.value = count;
        }

        setDietAllocation(
          rsvp.meat_count,
          rsvp.vegetarian_count
        );

        childChairValue = Math.min(
          Math.max(Number(rsvp.child_chair_count) || 0, 0),
          CHILD_CHAIR_MAX
        );
        updateChildChair();

        if (specialNeedsNote) {
          specialNeedsNote.value = rsvp.special_needs_note || "";
        }

        if (paperInvitation && rsvp.paper_invitation) {
          paperInvitation.value = rsvp.paper_invitation;
          updatePaperFields();
          if (paperDelivery) paperDelivery.value = rsvp.paper_delivery || "";
          updatePaperFields();
          if (paperAddress) paperAddress.value = rsvp.mailing_address || "";
        }

      }

      if (rsvpMessage) {

        rsvpMessage.textContent =
          "已找到你之前的回覆，可以重新開啟表單修改資料。";

        rsvpMessage.style.display = "block";
        rsvpMessage.style.visibility = "visible";
      }

      console.log("[RSVP] 已載入原本的回覆");

    } catch (error) {

      console.error("[RSVP] 載入回覆失敗：", error);

      if (rsvpMessage) {

        rsvpMessage.textContent =
          error.message || "編輯連結無效或已失效。";

        rsvpMessage.style.display = "block";
      }

      editToken = null;
    }
  }


  // =========================================
  // 09. 送出 RSVP
  // =========================================

  async function sendRsvp(form, status, successText) {

    if (!supabaseClient) {

      setFormStatus(form, "系統連線異常，請稍後再試。");
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const data = new FormData(form);

    const name = clean(data.get("name"), 50);
    const note = clean(data.get("note"), 500);
    const website = clean(data.get("website"));
    const selectedGuestSide = guestSide
  ? guestSide.value
  : "";

    if (!name) {

      setFormStatus(form, "請填寫姓名。");
      return;
    }
    if (status === "出席" && !selectedGuestSide) {

  setFormStatus(form, "請選擇親友分類。");
  return;
}

    let count = null;
    let meatCount = null;
    let vegetarianCount = null;

    if (status === "出席") {

      count = getRequiredCount();

      meatCount = meatValue;
      vegetarianCount = vegetarianValue;

      if (!Number.isInteger(count) || count < 1) {

        setFormStatus(form, "請選擇正確的出席人數。");
        return;
      }

      if (
        meatCount + vegetarianCount !== count ||
        meatCount < 0 ||
        vegetarianCount < 0
      ) {

        setFormStatus(form, "請確認葷食與素食人數。");
        return;
      }
    }

    let childChairCount = null;
    let specialNeeds = null;
    let paperNeed = null;
    let paperMethod = null;
    let mailingAddress = null;

    if (status === "出席") {

      childChairCount = childChairValue;
      specialNeeds = clean(specialNeedsNote ? specialNeedsNote.value : "", 500) || null;

      paperNeed = paperInvitation ? paperInvitation.value : "不需要";

      if (paperNeed === "需要") {

        paperMethod = paperDelivery ? paperDelivery.value : "";

        if (!paperMethod) {
          setFormStatus(form, "請選擇紙本喜帖的收取方式。");
          return;
        }

        if (paperMethod === "郵寄") {

          mailingAddress = clean(paperAddress ? paperAddress.value : "", 200);

          if (!mailingAddress) {
            setFormStatus(form, "請填寫郵寄地址。");
            return;
          }
        }
      }
    }

    // 防機器人
    if (website) return;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "送出中…";
    }

    setFormStatus(form, "");

    try {

      // =====================================
      // 呼叫 Edge Function
      // =====================================

      const { data: result, error } =
        await supabaseClient.functions.invoke(
          "rsvp-edit",
          {
            body: {
              action: "save",
              wedding_id: WEDDING_ID,
              name: name,
              status: status,
              count: count,
              meat_count: meatCount,
              vegetarian_count: vegetarianCount,
              guest_side: status === "出席" ? selectedGuestSide : null,
              child_chair_count: childChairCount,
              special_needs_note: specialNeeds,
              paper_invitation: paperNeed,
              paper_delivery: paperMethod,
              mailing_address: mailingAddress,
              note: note,
              website: website,
              token: editToken
            }
          }
        );

      if (error) throw error;

      if (!result || !result.success || !result.edit_token) {
        throw new Error(result?.message || "回覆儲存失敗");
      }

      // 保存這次取得的 Token
      editToken = result.edit_token;

      // 把 Token 放進網址，重新整理後仍可編輯
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.set("edit", editToken);

      window.history.replaceState(
        null,
        "",
        newUrl.toString()
      );

      // 重設表單
      if (status === "出席") {
        resetAttendForm();
      } else {
        form.reset();
        setFormStatus(form, "");
      }

      showSuccess(
        successText,
        editToken
      );

      console.log(
        "[RSVP] 資料送出成功",
        result.is_new ? "新增" : "更新"
      );

    } catch (error) {

      console.error("[RSVP] 送出失敗：", error);

      setFormStatus(
        form,
        "送出失敗：" + (error.message || "請稍後再試。")
      );

    } finally {

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "送出回覆";
      }
    }
  }


  // =========================================
  // 10. 出席表單事件
  // =========================================

  if (attendForm) {

    attendForm.addEventListener("submit", function (event) {

      event.preventDefault();

      sendRsvp(
        attendForm,
        "出席",
        "已收到你的回覆，我們等你來！♡"
      );

    });
  }


  // =========================================
  // 11. 婉拒表單事件
  // =========================================

  if (declineForm) {

    declineForm.addEventListener("submit", function (event) {

      event.preventDefault();

      sendRsvp(
        declineForm,
        "不克出席",
        "謝謝你的回覆，我們會想念你 ♡"
      );

    });
  }


  // =========================================
  // 12. 啟動時檢查是否為編輯連結
  // =========================================

  if (editToken) {
    loadExistingRsvp();
  }

});
