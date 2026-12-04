export const CLOUD_CONFIG = {
  // عند إنشاء مشروعك المجاني في Supabase ضع الرابط والمفتاح العام هنا
  // ليتحول مجلس الفوائد والتعليقات إلى مشاركة سحابية حية بين جميع المستخدمين
  supabaseUrl: '',
  supabaseAnonKey: '',
  developerEmail: 'fhad9009zz@gmail.com',
};

export function isCloudConfigured(): boolean {
  return Boolean(
    CLOUD_CONFIG.supabaseUrl.trim().length > 0 &&
      CLOUD_CONFIG.supabaseAnonKey.trim().length > 0
  );
}
