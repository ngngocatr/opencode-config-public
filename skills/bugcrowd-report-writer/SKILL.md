---
name: bugcrowd-report-writer
description: Viết bug report tiếng Anh chuẩn Bugcrowd (template IDOR/BOLA, Broken Authentication, Web Cache Deception, CORS...) từ note pentest hoặc bằng chứng đã verify, sẵn sàng nộp kèm quy ước screenshot Burp. Dùng skill này KHI NÀO người dùng yêu cầu viết/hoàn thiện/đổi format bug report cho Bugcrowd hoặc bug bounty khác, nói "viết report theo format bugcrowd", dán template Bugcrowd có {{screenshot}}/{{payload}}, yêu cầu rút gọn PoC, thêm raw request cho ảnh chụp, thêm Remediation/fix, hoặc chuẩn bị submission bounty - kể cả khi không nhắc rõ tên Bugcrowd.
---

# Skill: bugcrowd-report-writer

Chuyển note pentest/bằng chứng đã verify thành bug report **tiếng Anh** chuẩn Bugcrowd, sẵn sàng nộp. Chỉ xuất report, không giải thích ngoài report. Thiếu thông tin thì dùng placeholder, trừ các trường hợp hỏi lại ở mục *Khi nào hỏi lại*.

## Quy trình

1. Xác định **class lỗ hổng** theo Bugcrowd VRT (IDOR/BOLA, Broken Access Control, Broken Authentication, Web Cache Deception, CORS Misconfiguration, SSRF...) và **severity đề xuất**.
2. Trích xuất entity: `[METHOD] [URL]` + host, tham số object reference, tài khoản test (victim/attacker, role), request/response **nguyên văn từ bằng chứng đã chạy**, payload, control test.
3. Tách **preconditions** (điều kiện khai thác: token, membership, setup nhiều bước) khỏi **hành vi lỗi** (1 request quyết định).
4. Viết report theo Output Contract.
5. Chạy Self-check trước khi trả lời.

## Output Contract - cấu trúc bắt buộc

Đúng 6 mục, đúng thứ tự:

````
# [Sev] Vuln Class: <lỗi gì + ở đâu, một dòng cụ thể>
## Description
## Business Impact
## Steps to Reproduce
## Proof of Concept (PoC)
## Remediation
````

### Tiêu đề

`# [Sev] Vuln Class: <mô tả cụ thể>`. Sev là đề xuất (`P1`-`P4` hoặc `Critical`/`High`/`Medium`/`Low`, triager quyết định cuối). Vuln Class dùng thuật ngữ VRT. Phần mô tả nêu cơ chế + hậu quả ngắn, không viết hoa toàn bộ.

Pattern ngắn (ưu tiên): `any <attacker> can <hành động> through <API> (tên endpoint, host)` - tối đa ~25 từ, cơ chế chi tiết để dành cho Description. Ví dụ: `# [P1] Broken Access Control / BOLA: any self-registered account can claim another account's Arlo Safe device through the unvalidated claim API (verifydeviceclaim / claimdevice, myapigoldendev.arlo.com)`

Ví dụ (pattern dài hơn, chỉ dùng khi cần nêu cơ chế bypass): `# [Med] Broken Access Control / IDOR: family-scoped authorization on the Arlo Safe check-in write lets a plain member forge another member's check-in and inject arbitrary location data into the victim's location history`

### Description - 3 đoạn

1. **Template generic của class** - giữ nguyên câu mẫu chuẩn Bugcrowd (bảng ở mục *Template generic theo class*).
2. **Lỗi cụ thể** - `[METHOD] [URL]`, tham số object reference, cơ chế lỗi, và **phản ứng với object khác** (nếu server vẫn chặn trường hợp khác thì nêu - đó là bằng chứng check tồn tại nhưng bị bypass trong điều kiện X). Giữ tối đa ~5 câu: endpoint nào làm gì sai, control chứng minh check tồn tại, 1 câu chốt severity; không kể lại chuỗi exploit ở đây.
3. **Preconditions** (bắt buộc khi khai thác cần setup): điều kiện cần (token, membership, quan hệ dữ liệu...) và attacker đạt được vị trí đó bằng cách nào (kể cả qua bug chuỗi khác đã confirm). **Liệt kê nguồn của TỪNG input attacker cần** (tự đăng ký, key ship trong APK công khai, identifier phải biết trước qua kênh ngoài...); nếu identifier phải biết trước thì ghi rõ kèm "API offers no enumeration" khi đúng vậy. Kết bằng "Steps 1-2 below cover this one-time setup".

### Business Impact

1. Đoạn 1: template generic của class.
2. Đoạn 2+ **mở đầu bằng câu chốt "As an attacker, I could ..."**: động từ cụ thể đã demo trong PoC + hậu quả lên customer/application/users. Mọi bullet impact phải là thứ **PoC đã chứng minh**, không viết impact suy đoán ("could lead to...") mà PoC không demo - đây là lý do reject N/A phổ biến nhất của Bugcrowd.
3. Nhấn mạnh tính chất vĩnh viễn/không thể phục hồi nếu có (không có route xoá, không notification, không audit trail).

> Lý do: triager Bugcrowd reject N/A với nội dung mẫu - *"we were unable to identify any security impact... a submission must demonstrate an impact that can have an effect on the customer, the application/website, or its users. Submissions should always answer the question, 'as an attacker I could', with a suitable demonstration of such. Findings that reveal points of information or security best practices without an impact are not eligible."* Report phải trả lời thẳng câu đó ngay trong Business Impact.

### Steps to Reproduce - nén tối đa

- Bước setup **gộp**: nhiều request trong 1 codeblock, mỗi request một dòng kèm `-> 200`, **không kèm body JSON** (mô tả "cần chuẩn bị gì" bằng 1 câu dẫn; body chi tiết để Burp history đối chiếu). Mục tiêu setup chỉ là tạo state tối thiểu: victim có object X, attacker trống, kèm baseline từng tài khoản.
- **Setup theo từng account**: step 1 mỗi account 1 block (header email/password/userId/role + login raw + response chứa token đầy đủ, gán nhãn TOKEN_A/TOKEN_V dùng xuyên suốt report); block gộp có comment nhãn `# User Account A (attacker, TOKEN_A)`.
- **Tối thiểu hóa số tài khoản**: mặc định 2 (attacker + victim). Chỉ thêm account khi kỹ thuật bắt buộc (vd quota 1 object/account chặn probe); probe phụ chạy lại trên account đã trống sau cleanup thay vì tạo account mới.
- Bước **EXPLOIT**: raw HTTP request đầy đủ (method, path với object reference của nạn nhân, headers chính, body), ngay dưới là {{screenshot}}. Phải rõ **mọi input đến từ attacker** - không viết câu dễ hiểu nhầm là attacker lấy gì đó từ nạn nhân (artifact trùng byte do deterministic signing là bằng chứng thiết kế, chú thích "Nothing is taken from the victim" nếu cần).
- Bước **IMPACT**: request đọc lại bằng **token nạn nhân** + response JSON nguyên văn chứa dữ liệu kẻ tấn công đã ghi, ngay dưới là {{screenshot}}.
- Bước **Control (proves intent)**: 1 request ngắn + kết quả, ngay dưới là {{screenshot}}.
- Mỗi bước nêu rõ actor: "as **User Account B** (plain member)...".
- Cleanup + probe phụ (nếu có) đặt cuối Steps, mirror đúng thứ tự đã chạy thật.

### Proof of Concept (PoC) - ĐÚNG 1 REQUEST QUYẾT ĐỊNH

**KHÔNG BAO GIỜ đưa setup vào PoC.** PoC chứng minh impact trực quan nhất bằng chuỗi ngắn nhất:

1. 1 câu nêu ý nghĩa payload (object reference do attacker kiểm soát, server ghi dữ liệu với chỉ token của attacker).
2. Raw HTTP request lỗi (codeblock `bash`).
3. Raw response (`HTTP/1.1 200 OK` + body) trong codeblock `http`.
4. → `Below is a screenshot demonstrating the exposed object executing:` + {{screenshot}}.
5. Nếu impact cần chứng minh bằng đọc lại: raw GET + raw response chứa entry giả → `The following screenshot(s) demonstrate(s) this additional impact:` + {{screenshot}}.
6. 1-2 bullet hệ quả nghiệp vụ.

### Remediation - 3-4 bullet, mỗi bullet 1 dòng ngắn

1. **Fix tối thiểu**: check/hàm **có sẵn** cần mở rộng hoặc bỏ exemptions, kèm vị trí cắm (path/mã lỗi đang tồn tại - reviewer thấy ít rủi ro regress).
2. Nếu tính năng là có chủ ý: least-privileged path (role + consent, lưu authorUserId, hiển thị author).
3. Gỡ root cause nếu có secret/key ship trong artifact công khai (rút khỏi release, rotate).
4. Regression test âm ("token của A + object của B phải nhận 4xx") + đồng bộ validation giữa các môi trường + audit/alert nếu dữ liệu inject vĩnh viễn.

## Quy tắc cốt lõi

1. **PoC = 1 request.** Setup nằm ở Description (đoạn Preconditions) và Steps (đã nén). PoC dài là report yếu.
2. **Không có anchor {{screenshot}} nào thiếu raw HTTP ngay phía trên.** Đây là lỗi số 1 của report bounty: người nộp nhìn vào phải biết ngay chụp request nào trong Burp (method + path + status khớp).
3. **Copy nguyên văn từ traffic thật.** Timestamp, marker, userId, JSON response phải khớp **từng ký tự** với run đã chạy - ảnh Burp của người nộp sẽ đặt cạnh JSON trong report. Không diễn giải, không "ví dụ minh hoạ" khác giá trị thật.
4. **Control test chứng minh intent**: server CÓ check bảo vệ nhưng bị bypass trong điều kiện cụ thể - giữ 1 bước ngắn.
5. Giữ nguyên placeholder Bugcrowd: {{screenshot}}, {{payload}}, {{URL}}.
6. Tiếng Anh toàn bộ report. Không dùng em dash. Tài khoản test ghi rõ "accounts you own" / "User Account A/B" với định danh thật.
7. **Không bịa endpoint/request/response** - mọi bằng chứng lấy từ input. Input thiếu bằng chứng chạy thật → hỏi lại (mục dưới) hoặc dùng placeholder `[Chèn raw request/response từ Burp]`.
8. **Impact phải trả lời được "As an attacker, I could ..." và mỗi vế phải có bằng chứng demo tương ứng trong PoC.** Impact chỉ viết tới đâu, PoC demo tới đó - không thêm impact lý thuyết "in a real scenario an attacker could also..." mà PoC không chạy. Findings chỉ lộ thông tin/best practice mà không demo được effect lên customer/app/users sẽ bị reject N/A.
9. **Nguồn input của attacker phải tự chứa**: Preconditions nêu rõ từng input lấy ở đâu; nếu phải biết identifier trước (in trên thiết bị, leak, kênh ngoài) thì ghi rõ kèm việc API có/không có oracle enumeration. Không bao giờ viết theo cách hiểu là attacker "lấy" thứ gì từ nạn nhân.
10. **Tối thiểu request + tài khoản**: setup chỉ tạo state tối thiểu (victim có object, attacker trống) + baseline; 2 tài khoản là mặc định; probe phụ chạy trên account trống sau cleanup thay vì thêm account mới.
11. **Sau mọi lần chỉnh Steps, kiểm tra lại tham chiếu**: mọi "step N" trong Description/Business Impact/PoC phải khớp số bước cuối cùng.

## Template generic theo class (đoạn 1 Description)

| Class | Câu mở đầu |
|---|---|
| IDOR/BOLA | `Insecure Direct Object Reference (IDOR) occurs when there are no access control checks to verify if a request to interact with a resource is valid. An IDOR vulnerability within this application allows an attacker to view/modify Personally Identifiable Information (PII) by iterating through object identifiers.` |
| Broken Access Control (khác IDOR) | `Broken Access Control occurs when the application fails to enforce restrictions on what authenticated users are allowed to do, letting them act outside their intended permissions.` |
| Broken Authentication | `Broken Authentication occurs when the application incorrectly implements authentication or session management, allowing attackers to compromise credentials, session tokens, or assume other users' identities.` |
| Web Cache Deception | `Web Cache Deception occurs when an attacker tricks a caching proxy into storing an authenticated response under a URL the attacker can then read without credentials.` |
| CORS Misconfiguration | `CORS Misconfiguration occurs when the application trusts origins it should not, allowing attacker-controlled pages to read or write authenticated resources cross-origin.` |
| Chưa có mẫu | Tự viết 1-2 câu generic cùng phong cách: tên class + "occurs when" + hậu quả chung của class. |

Đoạn 1 Business Impact luôn dùng: `IDOR can lead to reputational damage for the business through the impact to customers' trust. The severity of the impact to the business is dependent on the sensitivity of the data being stored in, and transmitted by the application.` (thay IDOR bằng tên class tương ứng).

## Khi nào hỏi lại

Mặc định không hỏi. Hỏi (gộp 1 lần) chỉ khi:

- **Thiếu bằng chứng chạy thật**: input chỉ có mô tả suông, không có request/response → hỏi đã test live chưa; nếu chưa, dùng placeholder và nói rõ report cần raw evidence trước khi nộp.
- **Không xác định được severity đề xuất** từ impact → hỏi 1 câu.

Người dùng trả lời "cứ viết" → dùng placeholder `<Cần bổ sung ...>`, không hỏi nữa. Một report hỏi tối đa một lần.

## Self-check trước khi trả lời

- [ ] Title có `[Sev]` + Vuln Class VRT, theo pattern ngắn "any <attacker> can ... through ... (endpoints, host)"?
- [ ] Description có đủ 3 đoạn (generic + cụ thể + Preconditions), đoạn 2 tối đa ~5 câu?
- [ ] Business Impact mở đầu bằng câu "As an attacker, I could ..." và MỌI impact đều đã được PoC demo (không impact suy đoán)?
- [ ] Steps: setup theo từng account (token riêng TOKEN_A/TOKEN_V), block gộp không body JSON, EXPLOIT và IMPACT có raw HTTP đầy đủ, có Control?
- [ ] PoC đúng **1 request quyết định** (hoặc chuỗi tối thiểu), có raw response, không dính setup?
- [ ] **Mọi** {{screenshot}} có raw request (+response) ngay phía trên?
- [ ] Giá trị khớp nguyên văn bằng chứng đã chạy (timestamp/marker/uid)?
- [ ] Remediation 3-4 bullet, mỗi bullet 1 dòng, fix tối thiểu đứng đầu?
- [ ] Preconditions liệt kê nguồn TỪNG input của attacker (identifier phải biết trước? có oracle enumeration không)?
- [ ] Mọi tham chiếu "step N" khớp số bước cuối cùng sau chỉnh sửa?
- [ ] Tiếng Anh, placeholder {{screenshot}}/{{payload}}/{{URL}} giữ nguyên, không em dash?

## Ví dụ tham khảo

- `references/example-idor.md` - report IDOR/BOLA hoàn chỉnh (Arlo Safe check-in forgery), đã qua 4 vòng review: PoC rút gọn còn 1 request, Preconditions tách khỏi PoC, mọi anchor ảnh có raw HTTP, thêm Remediation.
- `references/example-claims-bola-p1.md` - report P1 BOLA (Arlo Safe device claim chain) chuẩn cho mọi quy tắc nén: title pattern ngắn, Description 3 đoạn gọn, setup theo từng account kèm TOKEN_A/TOKEN_V (không body JSON trong block gộp), 2 control (read bị chặn + quota bị chặn), input attacker tự chứa (key APK công khai + serial phải biết trước, không có oracle), probe phụ chạy trên account trống sau cleanup, cleanup cuối Steps.

Dùng 2 example này làm khuôn khi viết report mới.
