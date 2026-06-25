import pandas as pd
from mlxtend.preprocessing import TransactionEncoder
from mlxtend.frequent_patterns import fpgrowth, association_rules
from typing import List
from app.dto.association import AssociationTaskRequest, AssociationRule
import numpy as np

class AssociationService:
    def __init__(self):
        self.te = TransactionEncoder()

    def analyze_patterns(self, request: AssociationTaskRequest) -> List[AssociationRule]:
        """
        核心分析逻辑：数据转换 -> 频繁项集挖掘 -> 关联规则生成
        """
        # 1. 数据预处理：将 List[List[str]] 转换为 One-Hot 矩阵
        # fit 训练模型，transform 转换数据
        # 1. 转换数据
        te_ary = self.te.fit(request.transactions).transform(request.transactions)

        # 2. 使用 np.asarray 强制转换，这能处理普通数组，也能处理稀疏矩阵
        # 同时满足 Pylance 的类型推断
        df = pd.DataFrame(np.asarray(te_ary), columns=self.te.columns_)

        print(f"  [FP-Growth] 数据转换完成 | 商品种类: {len(self.te.columns_)} | 事务数: {len(request.transactions)}")

        # 2. 计算频繁项集 (Frequent Itemsets)
        # use_colnames=True 表示使用 SKU 名称作为列名
        frequent_itemsets = fpgrowth(
            df,
            min_support=request.minSupport,
            use_colnames=True
        )
        print(f"  [FP-Growth] 频繁项集挖掘完毕 | minSupport={request.minSupport} | 频繁项集数: {len(frequent_itemsets)}")

        if frequent_itemsets.empty:
            print(f"  [FP-Growth] ⚠️ 未发现频繁项集，分析终止")
            return []

        # 3. 生成关联规则 (Association Rules)
        # metric 使用 confidence（置信度），阈值由 Java 端传参决定
        rules_df = association_rules(
            frequent_itemsets,
            metric="confidence",
            min_threshold=request.minConfidence
        )
        print(f"  [FP-Growth] 关联规则生成完毕 | minConfidence={request.minConfidence} | 规则数: {len(rules_df)}")

        if rules_df.empty:
            print(f"  [FP-Growth] ⚠️ 未生成有效关联规则")
            return []

        # 4. 结果序列化：转换为 DTO 对象列表
        # lift > 1 表示 A 对 B 有正向促进作用
        result_rules = []
        for _, row in rules_df.iterrows():
            result_rules.append(AssociationRule(
                antecedents=list(row['antecedents']),
                consequents=list(row['consequents']),
                support=float(row['support']),
                confidence=float(row['confidence']),
                lift=float(row['lift']),
                count=int(row['support'] * len(request.transactions))
            ))
            
        return result_rules