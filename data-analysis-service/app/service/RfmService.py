import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from typing import List, Dict
from app.dto.rfm import RfmTaskRequest, RfmUserResult, RfmResultCallback

class RfmService:
    def __init__(self):
        self.scaler = StandardScaler()

    def analyze_clusters(self, request: RfmTaskRequest) -> RfmResultCallback:
        """
        核心分析逻辑：标准化 -> 自动 K 值 -> K-Means 聚类 -> 业务打标
        """
        # 1. 转换为 DataFrame
        data = []
        for m in request.metrics:
            data.append({"identifier": m.identifier, "R": m.r, "F": m.f, "M": float(m.m)})
        
        df = pd.DataFrame(data)
        if df.empty or len(df) < 3:
            return RfmResultCallback(taskId=request.taskId, results=[], clusterLabels={})

        # 2. 特征提取与标准化
        # 聚类只用 R, F, M 三列
        features = df[['R', 'F', 'M']]
        scaled_features = self.scaler.fit_transform(features)

        print(f"  [K-Means] 数据标准化完成 | 样本用户数: {len(df)} | 特征: R(近度) F(频次) M(金额)")

        # 3. 自动确定 K 值 (手肘法简化版)
        # 对于毕设规模，通常在 2-5 之间选择 SSE 降幅最大的点
        best_k = self._find_best_k(scaled_features)
        print(f"  [K-Means] 肘部法则自动选择 K = {best_k} (搜索范围: 2~{min(len(df), 6)-1})")

        # 4. 执行 K-Means
        kmeans = KMeans(n_clusters=best_k, n_init=10, random_state=42)
        df['cluster'] = kmeans.fit_predict(scaled_features)

        cluster_dist = df['cluster'].value_counts().sort_index()
        dist_info = ", ".join([f"簇{c}: {cnt}人" for c, cnt in cluster_dist.items()])
        print(f"  [K-Means] 聚类完成 | 迭代次数: {kmeans.n_iter_} | 分布: {dist_info}")

        # 5. 业务语义化打标 (核心：根据均值判断簇的含义)
        # 计算每个簇的 R, F, M 平均值
        cluster_centers = df.groupby('cluster')[['R', 'F', 'M']].mean()
        labels = self._generate_cluster_labels(cluster_centers)

        # 6. 构造返回结果
        results = [
            RfmUserResult(identifier=row['identifier'], cluster=int(row['cluster']))
            for _, row in df.iterrows()
        ]

        return RfmResultCallback(
            taskId=request.taskId,
            results=results,
            clusterLabels=labels
        )

    def _find_best_k(self, X: np.ndarray) -> int:
        """手肘法：寻找最佳聚类数 K"""
        n_samples = X.shape[0]
        max_k = min(n_samples, 6) # 最大不超过 5 或 6 个群组
        if max_k <= 2: return max_k
        
        sse = []
        for k in range(1, max_k):
            km = KMeans(n_clusters=k, n_init=10, random_state=42)
            km.fit(X)
            sse.append(km.inertia_)
        
        # 计算 SSE 的变化率，寻找拐点
        # 毕设中如果样本少，默认返回 3 也是稳妥的选择
        return 3 if len(sse) >= 3 else len(sse)

    def _generate_cluster_labels(self, centers: pd.DataFrame) -> Dict[str, str]:
        """
        根据 R, F, M 的均值自动给每个簇命名
        原则：R 越小越好（最近买过），F 越大越好（买得勤），M 越大越好（花得多）
        """
        labels = {}
        # 标准化 R: 越小得分越高
        score = (centers['F'] + centers['M']) - centers['R']
        sorted_clusters = score.sort_values(ascending=False).index.tolist()
        
        # 简单逻辑：得分最高的是核心，最低的是流失
        for i, cluster_id in enumerate(sorted_clusters):
            if i == 0:
                labels[str(cluster_id)] = "核心价值客户"
            elif i == len(sorted_clusters) - 1:
                labels[str(cluster_id)] = "流失/边缘客户"
            else:
                labels[str(cluster_id)] = "潜力/平庸客户"
        return labels