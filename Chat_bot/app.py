import base64
import uuid
import streamlit as st
from doctor_chatbot import send_message

# This file is a local visual prototype only. The FastAPI backend should import
# chatbot.ChatbotService and retain ownership of HTTP, authentication, and storage.

# 1. إعدادات الصفحة
st.set_page_config(
    page_title="MedNexa Doctor AI Assistant",
    page_icon="🧠",
    layout="wide"
)

# تظبيط اتجاه النصوص تلقائياً (RTL للعربي والمصري، وLTR للإنجليزي)
st.markdown(
    """
    <style>
    .stChatMessage p, .stChatMessage li, .stChatMessage div[data-testid="stMarkdownContainer"] > p {
        unicode-bidi: plaintext;
        text-align: start;
        line-height: 1.7;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

st.title("🧠 MedNexa — Doctor Clinical AI Assistant")
st.caption("Powered by Osborn's Brain Knowledge Base, Grad-CAM XAI Vision & AgentRouter (gpt-6.2-sol)")

# 2. تهيئة ذاكرة المحادثة في الجلسة
if "conversation_id" not in st.session_state:
    st.session_state.conversation_id = str(uuid.uuid4())

if "messages" not in st.session_state:
    st.session_state.messages = []

# 3. القائمة الجانبية (رفع صورة Grad-CAM + محاكاة بيانات المريض وتقرير موديل الأشعة)
with st.sidebar:
    st.header("🔬 Grad-CAM XAI Upload")
    uploaded_file = st.file_uploader(
        "ارفع صورة الـ Grad-CAM Heatmap هنا",
        type=["png", "jpg", "jpeg"],
        help="ارفع صورة خريطة الانتباه (Grad-CAM) الناتجة من موديل الأشعة ليقوم المساعد بتفسيرها طبياً."
    )

    image_b64 = None
    image_mime = "image/jpeg"
    image_bytes = None
    if uploaded_file is not None:
        image_bytes = uploaded_file.getvalue()
        image_mime = uploaded_file.type or "image/jpeg"
        image_b64 = base64.b64encode(image_bytes).decode("utf-8")
        st.image(image_bytes, caption="معاينة صورة الـ Grad-CAM المرفوعة", use_container_width=True)

    st.divider()
    st.header("📋 Patient & Radiology Context")
    st.info("تقدر تعدل بيانات الحالة هنا أو تسيبها فاضية لو بتسأل سؤال طبي عام.")
    
    use_context = st.checkbox("تفعيل سياق حالة المريض (Radiology AI)", value=True)
    patient_id = st.text_input("Patient ID", value="pt_1042", disabled=not use_context)
    report_id = st.text_input("Report ID", value="rep_8891", disabled=not use_context)
    clinical_summary = st.text_area(
        "Radiology AI Preliminary Finding",
        value="Brain MRI: Suspected high-grade glioma in the left occipital/posterior temporal lobe. Confidence: 0.94.",
        height=130,
        disabled=not use_context
    )

    st.divider()
    if st.button("🗑️ بدء محادثة جديدة (Clear Chat)", use_container_width=True):
        st.session_state.messages = []
        st.session_state.conversation_id = str(uuid.uuid4())
        st.rerun()

# 4. عرض رسائل المحادثة السابقة
for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        if msg.get("image"):
            st.image(msg["image"], width=280)
        st.markdown(msg["content"])
        # عرض المصادر تحت رد المساعد لو موجودة
        if msg["role"] == "assistant" and msg.get("sources"):
            with st.expander(f"📚 المراجع الطبية المستشهد بها ({len(msg['sources'])} مصادر)"):
                for idx, src in enumerate(msg["sources"], start=1):
                    st.markdown(f"**[Source {idx}] {src['title']} — صفحة {src['page']}**")
                    st.caption(src["excerpt"])

# 5. مربع كتابة رسالة الدكتور
if prompt := st.chat_input("اكتب سؤالك هنا أو اطلب تحليل صورة الـ Grad-CAM..."):
    # عرض رسالة المستخدم (والصورة إن وجدت) فوراً
    user_msg = {"role": "user", "content": prompt}
    if image_bytes:
        user_msg["image"] = image_bytes
    st.session_state.messages.append(user_msg)

    with st.chat_message("user"):
        if image_bytes:
            st.image(image_bytes, width=280)
        st.markdown(prompt)

    # تجهيز السياق وتاريخ المحادثة للدالة
    history_payload = [
        {"role": m["role"], "content": m["content"]}
        for m in st.session_state.messages[:-1]
    ]

    context_payload = {"conversation_history": history_payload}
    if use_context:
        context_payload.update({
            "patient_id": patient_id,
            "report_id": report_id,
            "authorized_clinical_summary": clinical_summary
        })

    # استدعاء الشات بوت وعرض الرد
    with st.chat_message("assistant"):
        with st.spinner("جاري تحليل خريطة الـ Grad-CAM والبحث في مرجع Osborn's Brain..."):
            try:
                response = send_message(
                    message=prompt,
                    conversation_id=st.session_state.conversation_id,
                    context=context_payload,
                    image_base64=image_b64,
                    image_mime=image_mime
                )
                answer = response["answer"]
                sources = response.get("sources", [])

                st.markdown(answer)
                if sources:
                    with st.expander(f"📚 المراجع الطبية المستشهد بها ({len(sources)} مصادر)"):
                        for idx, src in enumerate(sources, start=1):
                            st.markdown(f"**[Source {idx}] {src['title']} — صفحة {src['page']}**")
                            st.caption(src["excerpt"])

                st.session_state.messages.append({
                    "role": "assistant",
                    "content": answer,
                    "sources": sources
                })
            except Exception as e:
                st.error(f"حدث خطأ أثناء الاتصال: {e}")