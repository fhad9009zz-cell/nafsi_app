import { AlertTriangle, RefreshCw } from 'lucide-react-native';
import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  componentStack: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      componentStack: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'حدث خلل غير متوقع في عرض هذه الواجهة.',
      componentStack: '',
    };
  }

  componentDidCatch(_error: Error, errorInfo: ErrorInfo): void {
    if (errorInfo?.componentStack) this.setState({ componentStack: errorInfo.componentStack.split("\n").slice(0, 4).join(" ") });
    // حارس المعالجة الذاتية يعزل الخلل ليحفظ استقرار باقي التطبيق
  }

  private handleRecover = (): void => {
    this.setState({ hasError: false, errorMessage: '', componentStack: '' });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <View className="flex-1 items-center justify-center bg-ivory dark:bg-nightBg px-6">
          <View className="w-full max-w-md rounded-3xl border border-sand/30 bg-white dark:bg-nightCard p-6 items-center">
            <View className="w-14 h-14 rounded-2xl bg-coralSoft/15 items-center justify-center mb-4">
              <AlertTriangle size={28} color="#C26D5B" />
            </View>
            <Text className="text-xl font-bold text-ink dark:text-ivory text-center mb-2">
              تم عزل خلل مؤقت تلقائياً
            </Text>
            <Text className="text-sm text-slate-600 dark:text-slate-300 text-center leading-6 mb-5">
              حرصاً على سلاسة تجربتك في تطبيق «صحبة القرآن»، تم إيقاف هذا الجزء مؤقتاً
              ولم تتأثر بياناتك المحلية.
            </Text>
            {this.state.errorMessage ? (
              <View className="w-full rounded-2xl bg-ivory dark:bg-nightBg px-4 py-3 mb-5 border border-slate-200 dark:border-slate-800">
                <Text
                  className="text-xs text-slate-500 dark:text-slate-400 text-center"
                  numberOfLines={3}
                >
                  {this.state.errorMessage}{this.state.componentStack ? `\n${this.state.componentStack}` : ""}
                </Text>
              </View>
            ) : null}
            <Pressable
              onPress={this.handleRecover}
              className="w-full flex-row items-center justify-center gap-2 rounded-2xl bg-sage py-3.5 px-5 active:opacity-85"
            >
              <RefreshCw size={18} color="#FFFFFF" />
              <Text className="text-base font-bold text-white">
                إعادة التنشيط الآن
              </Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}
